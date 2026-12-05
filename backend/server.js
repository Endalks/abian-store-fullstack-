const express = require("express");
const cors = require("cors");
const crypto = require("crypto");
const fs = require("fs");
const path = require("path");
const mongoose = require("mongoose");

let bcrypt = null;
try {
  bcrypt = require("bcryptjs");
} catch {
  try {
    bcrypt = require("bcrypt");
  } catch {}
}

const app = express();
app.use(cors());
app.use(express.json({ limit: "5mb" }));

const PORT = 5000;
const MONGO_URI = process.env.MONGO_URI || "mongodb://127.0.0.1:27017/abian_store";
const OWNER_KEY = process.env.OWNER_KEY || "ABIAN-OWNER-2026";

const userSchema = new mongoose.Schema({
  name: String,
  email: { type: String, unique: true, lowercase: true },
  password: String,
  role: { type: String, default: "user" },
  actingAsOwnerWhenAbsent: { type: Boolean, default: false },
  adminInviteStatus: { type: String, default: "none" },
  adminInvitedBy: { type: String, default: "" },
  isRestricted: { type: Boolean, default: false },
  restrictionReason: { type: String, default: "" },
  restrictedByName: { type: String, default: "" },
  restrictedByRole: { type: String, default: "" },
  restrictedAt: { type: String, default: "" },
  createdAt: { type: Date, default: Date.now },
});

const itemSchema = new mongoose.Schema({
  title: String,
  code: String,
  category: { type: String, default: "General" },
  price: { type: Number, default: 0 },
  qty: { type: Number, default: 0 },
  maxOrderPerUser: { type: Number, default: 0 },
  createdByName: String,
  createdByRole: String,
  createdAt: { type: Date, default: Date.now },
});

const orderLineSchema = new mongoose.Schema(
  {
    itemId: String,
    itemTitle: String,
    itemCode: String,
    qty: Number,
    unitPrice: Number,
    lineTotal: Number,
  },
  { _id: false }
);

const orderSchema = new mongoose.Schema({
  orderCode: String,
  isCartOrder: { type: Boolean, default: false },
  items: { type: [orderLineSchema], default: [] },
  // Legacy / single summary fields
  itemId: String,
  itemTitle: String,
  itemCode: String,
  qty: Number,
  unitPrice: Number,
  totalPrice: Number,
  customerName: String,
  customerEmail: String,
  status: { type: String, default: "pending" },
  approvedByName: String,
  approvedByEmail: String,
  approvedAt: String,
  soldByName: String,
  soldByEmail: String,
  soldAt: String,
  createdAt: { type: Date, default: Date.now },
});

const receiptSchema = new mongoose.Schema({
  receiptNumber: String,
  orderCode: String,
  isCartReceipt: { type: Boolean, default: false },
  items: { type: [orderLineSchema], default: [] },
  itemTitle: String,
  itemCode: String,
  qty: Number,
  unitPrice: Number,
  totalAmount: Number,
  customerName: String,
  customerEmail: String,
  soldByName: String,
  soldByEmail: String,
  soldByRole: String,
  approvedByName: { type: String, default: "" },
  soldAt: { type: Date, default: Date.now },
});

const stockReportSchema = new mongoose.Schema({
  alertType: String,
  itemId: String,
  itemTitle: String,
  itemCode: String,
  category: String,
  remainingQty: Number,
  triggeredByName: String,
  customerName: String,
  receiptNumber: String,
  notes: String,
  acknowledged: { type: Boolean, default: false },
  createdAt: { type: Date, default: Date.now },
});

const notificationSchema = new mongoose.Schema({
  recipientEmail: { type: String, default: "" },
  recipientRole: { type: String, default: "" },
  type: { type: String, default: "ALERT" },
  title: String,
  message: String,
  linkId: { type: String, default: "" },
  read: { type: Boolean, default: false },
  createdAt: { type: Date, default: Date.now },
});

const activitySchema = new mongoose.Schema({
  userEmail: String,
  userName: String,
  userRole: String,
  action: String,
  title: String,
  details: { type: String, default: "" },
  createdAt: { type: Date, default: Date.now },
});

const User = mongoose.models.User || mongoose.model("User", userSchema);
const Item = mongoose.models.Item || mongoose.model("Item", itemSchema);

const productRequestSchema = new mongoose.Schema({
  requestType: { type: String, enum: ["single", "bulk"], default: "single" },
  addMode: { type: String, enum: ["append", "replace"], default: "append" },
  itemsData: { type: Array, default: [] },
  submittedByName: { type: String, default: "Admin" },
  submittedByEmail: { type: String, default: "" },
  submittedByRole: { type: String, default: "admin" },
  status: { type: String, enum: ["pending", "approved", "rejected"], default: "pending" },
  reviewedByName: { type: String, default: "" },
  reviewedAt: { type: Date, default: null },
  createdAt: { type: Date, default: Date.now },
});

const ProductRequest = mongoose.models.ProductRequest || mongoose.model("ProductRequest", productRequestSchema);

function categoryPrefix(cat) {
  const clean = String(cat || "General").trim().toUpperCase();
  if (clean.startsWith("ELECTRON")) return "ELC";
  if (clean.startsWith("ACCESSOR")) return "ACC";
  if (clean.startsWith("OFFICE")) return "OFC";
  if (clean.startsWith("CLOTH")) return "CLT";
  if (clean.startsWith("FOOD")) return "FNB";
  const letters = clean.replace(/[^A-Z]/g, "").slice(0, 3);
  return (letters || "GEN").padEnd(3, "X");
}

async function generateNextUniqueIncrementalCode(categoryName, rawCode, usedSet = new Set()) {
  const existingItems = await Item.find({}, { code: 1 }).lean();
  const existingReqs = await ProductRequest.find({ status: "pending" }, { itemsData: 1 }).lean();

  let maxNum = 0;
  const takenCodes = new Set(usedSet);

  const scanCode = (c) => {
    if (!c) return;
    const str = String(c).trim().toUpperCase();
    takenCodes.add(str);
    const match = str.match(/(\d+)$/);
    if (match) {
      const n = parseInt(match[1], 10);
      if (!Number.isNaN(n) && n > maxNum) maxNum = n;
    }
  };

  for (const it of existingItems) scanCode(it.code);
  for (const rq of existingReqs) {
    if (Array.isArray(rq.itemsData)) {
      for (const line of rq.itemsData) scanCode(line.code);
    }
  }

  const prefix = categoryPrefix(categoryName);
  const trimmedRaw = String(rawCode || "").trim().toUpperCase();

  if (trimmedRaw && trimmedRaw !== "SKU-01" && !takenCodes.has(trimmedRaw)) {
    usedSet.add(trimmedRaw);
    return trimmedRaw;
  }

  let nextNum = maxNum + 1;
  let candidate = prefix + "-" + String(nextNum).padStart(4, "0");
  while (takenCodes.has(candidate)) {
    nextNum += 1;
    candidate = prefix + "-" + String(nextNum).padStart(4, "0");
  }
  usedSet.add(candidate);
  return candidate;
}
const Order = mongoose.models.Order || mongoose.model("Order", orderSchema);
const Receipt = mongoose.models.Receipt || mongoose.model("Receipt", receiptSchema);
const StockReport = mongoose.models.StockReport || mongoose.model("StockReport", stockReportSchema);
const Notification = mongoose.models.Notification || mongoose.model("Notification", notificationSchema);
const Activity = mongoose.models.Activity || mongoose.model("Activity", activitySchema);

const sessionStorePath = path.join(__dirname, "sessions.json");
let sessions = new Map();
try {
  if (fs.existsSync(sessionStorePath)) {
    const obj = JSON.parse(fs.readFileSync(sessionStorePath, "utf8"));
    sessions = new Map(Object.entries(obj));
  }
} catch {}

function persistSessions() {
  try {
    fs.writeFileSync(sessionStorePath, JSON.stringify(Object.fromEntries(sessions)), "utf8");
  } catch {}
}

async function verifyPassword(storedPassword, plainPassword) {
  if (!storedPassword || !plainPassword) return false;
  if (storedPassword === plainPassword) return true;
  if (bcrypt && /^\$2[aby]\$/.test(storedPassword)) {
    try {
      return await bcrypt.compare(plainPassword, storedPassword);
    } catch {}
  }
  const sha = crypto.createHash("sha256").update(plainPassword).digest("hex");
  return storedPassword === sha;
}

function sanitizeUser(u) {
  if (!u) return null;
  const obj = u.toObject ? u.toObject() : { ...u };
  delete obj.password;
  return obj;
}

async function getOwnerPresence() {
  const owner = await User.findOne({ role: "owner" });
  const ownerPresent = owner
    ? Array.from(sessions.values()).some((e) => String(e || "").toLowerCase() === owner.email.toLowerCase())
    : false;
  return { owner, ownerRegistered: Boolean(owner), ownerPresent };
}

function hasEffectiveOwnerPrivilege(userDoc, ownerPresent) {
  if (!userDoc) return false;
  if (userDoc.role === "owner") return true;
  if (userDoc.role === "admin" && !userDoc.isRestricted && Boolean(userDoc.actingAsOwnerWhenAbsent) && !ownerPresent) {
    return true;
  }
  return false;
}

async function addNotification({ recipientEmail = "", recipientRole = "", type = "ALERT", title, message, linkId = "" }) {
  await Notification.create({
    recipientEmail: recipientEmail ? recipientEmail.toLowerCase() : "",
    recipientRole,
    type,
    title,
    message,
    linkId,
    read: false,
  });
}

async function addActivity({ userEmail, userName, userRole, action, title, details = "" }) {
  await Activity.create({
    userEmail: userEmail ? userEmail.toLowerCase() : "",
    userName,
    userRole,
    action,
    title,
    details,
  });
}

async function checkStockAlerts(item, actor, customerName = "", receiptNumber = "") {
  const remaining = Number(item.qty || 0);
  if (remaining === 0) {
    const rep = await StockReport.create({
      alertType: "OUT_OF_STOCK",
      itemId: String(item._id),
      itemTitle: item.title,
      itemCode: item.code,
      category: item.category || "General",
      remainingQty: 0,
      triggeredByName: actor.name,
      customerName,
      receiptNumber,
      notes: `"${item.title}" reached 0 stock (Depleted).`,
    });
    await addNotification({
      recipientRole: "owner",
      type: "STOCK_DEPLETED",
      title: `Stock Depleted (0): ${item.title}`,
      message: `${item.title} (${item.code}) is now out of stock (0 left).`,
      linkId: String(rep._id),
    });
  } else if (remaining > 0 && remaining <= 4) {
    const rep = await StockReport.create({
      alertType: "LOW_STOCK",
      itemId: String(item._id),
      itemTitle: item.title,
      itemCode: item.code,
      category: item.category || "General",
      remainingQty: remaining,
      triggeredByName: actor.name,
      customerName,
      receiptNumber,
      notes: `"${item.title}" is running low (${remaining} units left).`,
    });
    await addNotification({
      recipientRole: "owner",
      type: "LOW_STOCK",
      title: `Low Stock Alert: ${item.title}`,
      message: `Only ${remaining} unit(s) left for ${item.title} (${item.code}).`,
      linkId: String(rep._id),
    });
  }
}

async function authMiddleware(req, res, next) {
  try {
    const header = req.headers.authorization || "";
    const token = header.startsWith("Bearer ") ? header.slice(7).trim() : "";
    if (!token || !sessions.has(token)) {
      return res.status(401).json({ message: "Unauthorized. Please sign in again." });
    }
    const email = sessions.get(token);
    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user) {
      sessions.delete(token);
      persistSessions();
      return res.status(401).json({ message: "User account no longer exists." });
    }
    const { ownerRegistered, ownerPresent } = await getOwnerPresence();
    req.user = user;
    req.token = token;
    req.ownerRegistered = ownerRegistered;
    req.ownerPresent = ownerPresent;
    req.isEffectiveOwner = hasEffectiveOwnerPrivilege(user, ownerPresent);
    next();
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
}

app.get("/api/system/owner-status", async (req, res) => {
  const { ownerRegistered, ownerPresent } = await getOwnerPresence();
  res.json({ ownerRegistered, ownerPresent });
});

app.post("/api/system/heartbeat", authMiddleware, async (req, res) => {
  res.json({
    ownerRegistered: req.ownerRegistered,
    ownerPresent: req.ownerPresent,
    effectiveOwner: req.isEffectiveOwner,
    user: sanitizeUser(req.user),
  });
});

app.post("/api/auth/register", async (req, res) => {
  try {
    const { name, email, password, requestAdmin } = req.body || {};
    const cleanEmail = String(email || "").trim().toLowerCase();
    const cleanPass = String(password || "").trim();
    const cleanName = String(name || "").trim() || cleanEmail.split("@")[0];

    if (!cleanEmail || !cleanPass) {
      return res.status(400).json({ message: "Email and password are required." });
    }
    const exists = await User.findOne({ email: cleanEmail });
    if (exists) {
      return res.status(409).json({ message: "An account with this email already exists." });
    }

    const role = requestAdmin ? "pending_admin" : "user";
    const newUser = await User.create({
      name: cleanName,
      email: cleanEmail,
      password: cleanPass,
      role,
    });

    await addActivity({
      userEmail: newUser.email,
      userName: newUser.name,
      userRole: newUser.role,
      action: "ACCOUNT_REGISTERED",
      title: `${newUser.name} (${role.toUpperCase()})`,
      details: requestAdmin
        ? "Registered and requested Admin role (pending Owner approval)."
        : "Registered as standard User.",
    });

    if (requestAdmin) {
      await addNotification({
        recipientRole: "owner",
        type: "ADMIN_REQUEST",
        title: `New Admin Approval Request: ${newUser.name}`,
        message: `${newUser.name} (${newUser.email}) requested Admin access.`,
        linkId: String(newUser._id),
      });
    }

    const token = crypto.randomBytes(24).toString("hex");
    sessions.set(token, newUser.email);
    persistSessions();

    res.json({
      token,
      user: sanitizeUser(newUser),
      message: requestAdmin
        ? "Registered! Admin permissions stay locked until the Owner approves your request."
        : "Account registered successfully.",
    });
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
});

app.post("/api/auth/owner-login", async (req, res) => {
  try {
    const { name, email, password, ownerKey } = req.body || {};
    const cleanEmail = String(email || "").trim().toLowerCase();
    const cleanPass = String(password || "").trim();
    const cleanName = String(name || "").trim() || "Store Owner";

    if (String(ownerKey || "").trim() !== OWNER_KEY) {
      return res.status(403).json({ message: "Invalid Owner Access Key. Use ABIAN-OWNER-2026." });
    }
    if (!cleanEmail || !cleanPass) {
      return res.status(400).json({ message: "Email and password are required." });
    }

    const existingOwner = await User.findOne({ role: "owner" });
    let account = await User.findOne({ email: cleanEmail });

    if (!existingOwner) {
      if (account) {
        account.role = "owner";
        account.actingAsOwnerWhenAbsent = false;
        account.password = cleanPass;
        if (name) account.name = cleanName;
        await account.save();
      } else {
        account = await User.create({
          name: cleanName,
          email: cleanEmail,
          password: cleanPass,
          role: "owner",
        });
      }
    } else if (existingOwner.email === cleanEmail) {
      existingOwner.password = cleanPass;
      if (name && String(name).trim()) existingOwner.name = cleanName;
      await existingOwner.save();
      account = existingOwner;
    } else if (!account) {
      account = await User.create({
        name: cleanName,
        email: cleanEmail,
        password: cleanPass,
        role: "pending_admin",
      });
      await addNotification({
        recipientRole: "owner",
        type: "ADMIN_REQUEST",
        title: `New Admin Approval Request: ${account.name}`,
        message: `${account.name} (${account.email}) requested Admin access.`,
        linkId: String(account._id),
      });
    } else {
      const ok = await verifyPassword(account.password, cleanPass);
      if (!ok) return res.status(401).json({ message: "Incorrect password." });
    }

    await addActivity({
      userEmail: account.email,
      userName: account.name,
      userRole: account.role,
      action: "SIGNED_IN",
      title: `${account.name} signed in`,
      details: `Role: ${account.role.toUpperCase()}`,
    });

    const token = crypto.randomBytes(24).toString("hex");
    sessions.set(token, account.email);
    persistSessions();

    res.json({
      token,
      user: sanitizeUser(account),
      ownerStatus: { ownerRegistered: true, ownerPresent: true },
      message: `Signed in as ${account.name} (${account.role.toUpperCase()})`,
    });
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
});

app.post("/api/auth/login", async (req, res) => {
  try {
    const { email, password } = req.body || {};
    const cleanEmail = String(email || "").trim().toLowerCase();
    const cleanPass = String(password || "").trim();

    const user = await User.findOne({ email: cleanEmail });
    if (!user) return res.status(401).json({ message: "No account found with this email." });

    const valid = await verifyPassword(user.password, cleanPass);
    if (!valid) {
      return res.status(401).json({ message: "Invalid email or password." });
    }

    if (user.password !== cleanPass) {
      user.password = cleanPass;
      await user.save();
    }

    await addActivity({
      userEmail: user.email,
      userName: user.name,
      userRole: user.role,
      action: "SIGNED_IN",
      title: `${user.name} signed in`,
      details: `Role: ${user.role.toUpperCase()}`,
    });

    const token = crypto.randomBytes(24).toString("hex");
    sessions.set(token, user.email);
    persistSessions();

    res.json({
      token,
      user: sanitizeUser(user),
      message: `Welcome back, ${user.name} (${user.role.toUpperCase()})`,
    });
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
});

app.post("/api/auth/logout", authMiddleware, (req, res) => {
  sessions.delete(req.token);
  persistSessions();
  res.json({ message: "Signed out" });
});

app.post("/api/auth/reset-credentials", async (req, res) => {
  try {
    const { currentEmail, ownerKey, newEmail, newPassword } = req.body || {};
    let target = await User.findOne({ email: String(currentEmail || "").trim().toLowerCase() });
    if (!target && String(ownerKey || "").trim() === OWNER_KEY) {
      target = await User.findOne({ role: "owner" });
    }
    if (!target) return res.status(404).json({ message: "Account not found." });
    if (target.role === "owner" && String(ownerKey || "").trim() !== OWNER_KEY) {
      return res.status(403).json({ message: "Valid Owner Key is required to reset Owner account." });
    }
    if (newEmail && String(newEmail).trim()) target.email = String(newEmail).trim().toLowerCase();
    if (newPassword && String(newPassword).trim().length >= 4) target.password = String(newPassword).trim();
    await target.save();
    res.json({ email: target.email, message: "Credentials updated successfully." });
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
});

app.patch("/api/auth/profile", authMiddleware, async (req, res) => {
  try {
    const { name, newEmail, currentPassword, newPassword } = req.body || {};
    const valid = await verifyPassword(req.user.password, String(currentPassword || ""));
    if (!valid) return res.status(400).json({ message: "Current password is incorrect." });
    if (name && String(name).trim()) req.user.name = String(name).trim();
    if (newEmail && String(newEmail).trim()) {
      const cleanNew = String(newEmail).trim().toLowerCase();
      sessions.delete(req.token);
      req.user.email = cleanNew;
      sessions.set(req.token, cleanNew);
      persistSessions();
    }
    if (newPassword && String(newPassword).trim().length >= 4) req.user.password = String(newPassword).trim();
    await req.user.save();
    res.json({ token: req.token, user: sanitizeUser(req.user), message: "Profile updated." });
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
});

app.get("/api/notifications", authMiddleware, async (req, res) => {
  const roles = [req.user.role];
  if (req.isEffectiveOwner && !roles.includes("owner")) roles.push("owner");
  const list = await Notification.find({
    $or: [{ recipientEmail: req.user.email.toLowerCase() }, { recipientRole: { $in: roles } }],
  })
    .sort({ createdAt: -1 })
    .limit(150);
  res.json(list);
});

app.post("/api/notifications/:id/read", authMiddleware, async (req, res) => {
  await Notification.findByIdAndUpdate(req.params.id, { read: true });
  res.json({ ok: true });
});

app.post("/api/notifications/read-all", authMiddleware, async (req, res) => {
  const roles = [req.user.role];
  if (req.isEffectiveOwner && !roles.includes("owner")) roles.push("owner");
  await Notification.updateMany(
    { $or: [{ recipientEmail: req.user.email.toLowerCase() }, { recipientRole: { $in: roles } }] },
    { read: true }
  );
  res.json({ ok: true });
});

app.get("/api/my-activity", authMiddleware, async (req, res) => {
  const list = await Activity.find({ userEmail: req.user.email.toLowerCase() })
    .sort({ createdAt: -1 })
    .limit(200);
  res.json(list);
});

app.get("/api/audit-logs", authMiddleware, async (req, res) => {
  if (!req.isEffectiveOwner) {
    return res.status(403).json({ message: "Only Owner (or authorized Acting Owner Admin) can view full system logs." });
  }
  const logs = await Activity.find().sort({ createdAt: -1 }).limit(300);
  res.json(
    logs.map((l) => ({
      _id: l._id,
      actorEmail: l.userEmail,
      actorName: l.userName,
      actorRole: l.userRole,
      action: l.action,
      itemTitle: l.title,
      details: l.details,
      createdAt: l.createdAt,
    }))
  );
});

app.get("/api/users", authMiddleware, async (req, res) => {
  if (!["owner", "admin"].includes(req.user.role) && !req.isEffectiveOwner) {
    return res.status(403).json({ message: "Access denied." });
  }
  const users = await User.find().sort({ createdAt: -1 });
  res.json(users.map(sanitizeUser));
});

app.post("/api/users/:id/invite-admin", authMiddleware, async (req, res) => {
  if (!req.isEffectiveOwner) {
    return res.status(403).json({ message: "Only Owner can promote or invite users to Admin." });
  }
  const target = await User.findById(req.params.id);
  if (!target) return res.status(404).json({ message: "User not found." });
  if (target.role === "owner") return res.status(400).json({ message: "Owner cannot be changed." });

  const directPromote = Boolean(req.body?.directPromote);
  if (directPromote) {
    target.role = "admin";
    target.adminInviteStatus = "accepted";
    target.adminInvitedBy = req.user.name;
    await target.save();

    await addNotification({
      recipientEmail: target.email,
      type: "ADMIN_PROMOTED",
      title: "You Are Now an Admin!",
      message: `${req.user.name} promoted you to Admin.`,
    });
    await addActivity({
      userEmail: req.user.email,
      userName: req.user.name,
      userRole: req.user.role,
      action: "USER_PROMOTED_ADMIN",
      title: `Promoted ${target.name} to Admin`,
      details: `${target.email} is now an Admin.`,
    });
    return res.json({ message: `"${target.name}" is now an Admin!` });
  }

  target.adminInviteStatus = "invited";
  target.adminInvitedBy = req.user.name;
  await target.save();

  await addNotification({
    recipientEmail: target.email,
    type: "ADMIN_INVITE",
    title: "Admin Role Invitation",
    message: `${req.user.name} invited you to become an Admin. Open your Dashboard to Accept or Decline.`,
  });

  res.json({ message: `Admin invitation sent to "${target.name}".` });
});

app.post("/api/users/:id/demote-admin", authMiddleware, async (req, res) => {
  if (!req.isEffectiveOwner) {
    return res.status(403).json({ message: "Only Owner can revoke Admin role." });
  }
  const target = await User.findById(req.params.id);
  if (!target) return res.status(404).json({ message: "Account not found." });
  if (target.role === "owner") return res.status(400).json({ message: "Owner cannot be demoted." });

  target.role = "user";
  target.actingAsOwnerWhenAbsent = false;
  target.adminInviteStatus = "none";
  await target.save();

  await addNotification({
    recipientEmail: target.email,
    type: "ADMIN_REVOKED",
    title: "Admin Role Removed",
    message: `Your Admin role and Acting Owner permission were removed by ${req.user.name}. Account is now User.`,
  });

  await addActivity({
    userEmail: req.user.email,
    userName: req.user.name,
    userRole: req.user.role,
    action: "ADMIN_DEMOTED",
    title: `Demoted ${target.name} to User`,
    details: `Admin privileges removed from ${target.email}.`,
  });

  res.json({ message: `Removed Admin role from "${target.name}" (now User).` });
});

app.post("/api/users/:id/delegate-owner", authMiddleware, async (req, res) => {
  if (!req.isEffectiveOwner) {
    return res.status(403).json({ message: "Only Owner can grant or revoke Acting Owner permission." });
  }
  const target = await User.findById(req.params.id);
  if (!target) return res.status(404).json({ message: "User not found." });
  if (target.role === "owner") return res.status(400).json({ message: "Owner is already the Owner." });

  const allow = Boolean(req.body?.allow);
  if (allow && target.role !== "admin") {
    target.role = "admin";
    target.adminInviteStatus = "accepted";
  }
  target.actingAsOwnerWhenAbsent = allow;
  await target.save();

  await addNotification({
    recipientEmail: target.email,
    type: allow ? "ACTING_OWNER_GRANTED" : "ACTING_OWNER_REVOKED",
    title: allow ? "Acting Owner Permission Granted" : "Acting Owner Permission Revoked",
    message: allow
      ? `${req.user.name} authorized you to act as Owner whenever the Owner is absent.`
      : `${req.user.name} revoked your Acting Owner permission.`,
  });

  await addActivity({
    userEmail: req.user.email,
    userName: req.user.name,
    userRole: req.user.role,
    action: allow ? "GRANTED_ACTING_OWNER" : "REVOKED_ACTING_OWNER",
    title: `${allow ? "Granted" : "Revoked"} Acting Owner for ${target.name}`,
    details: `${target.email} (${target.role})`,
  });

  res.json({
    message: allow
      ? `"${target.name}" is now authorized to act as Owner when Owner is absent.`
      : `Revoked Acting Owner permission from "${target.name}".`,
  });
});

app.post("/api/auth/respond-admin-invite", authMiddleware, async (req, res) => {
  const decision = req.body?.decision === "accept" ? "accept" : "decline";
  if (decision === "accept") {
    req.user.role = "admin";
    req.user.adminInviteStatus = "accepted";
    await req.user.save();

    await addNotification({
      recipientRole: "owner",
      type: "ADMIN_ACCEPTED",
      title: `${req.user.name} Accepted Admin Role`,
      message: `${req.user.name} (${req.user.email}) accepted the Admin role.`,
    });
    return res.json({ user: sanitizeUser(req.user), message: "You are now an Admin." });
  } else {
    req.user.adminInviteStatus = "declined";
    if (req.user.role === "pending_admin") req.user.role = "user";
    await req.user.save();
    return res.json({ user: sanitizeUser(req.user), message: "Admin invitation declined." });
  }
});

app.post("/api/users/:id/approve-admin", authMiddleware, async (req, res) => {
  if (!req.isEffectiveOwner) {
    return res.status(403).json({ message: "Only Owner can approve or reject Admin requests." });
  }
  const target = await User.findById(req.params.id);
  if (!target) return res.status(404).json({ message: "User not found." });

  const decision = req.body?.decision === "approve" ? "approve" : "reject";
  if (decision === "approve") {
    target.role = "admin";
    target.adminInviteStatus = "accepted";
    await target.save();
    await addNotification({
      recipientEmail: target.email,
      type: "ADMIN_APPROVED",
      title: "Admin Role Approved!",
      message: `Your Admin role was approved by ${req.user.name}.`,
    });
    return res.json({ message: `Approved "${target.name}" as Admin!` });
  } else {
    target.role = "user";
    target.adminInviteStatus = "none";
    await target.save();
    return res.json({ message: `Declined Admin request for "${target.name}".` });
  }
});

app.post("/api/users/:id/restrict", authMiddleware, async (req, res) => {
  if ((!["owner", "admin"].includes(req.user.role) && !req.isEffectiveOwner) || req.user.isRestricted) {
    return res.status(403).json({ message: "Insufficient permission." });
  }
  const target = await User.findById(req.params.id);
  if (!target || target.role === "owner") {
    return res.status(400).json({ message: "Cannot restrict this account." });
  }
  if (!req.isEffectiveOwner && req.user.role === "admin" && target.role === "admin") {
    return res.status(403).json({ message: "Admin cannot restrict another Admin unless granted Owner delegation." });
  }

  const restrict = Boolean(req.body?.restrict);
  const reason = String(req.body?.reason || "").trim();

  target.isRestricted = restrict;
  if (restrict) target.actingAsOwnerWhenAbsent = false;
  target.restrictionReason = restrict ? reason : "";
  target.restrictedByName = restrict ? req.user.name : "";
  target.restrictedByRole = restrict ? req.user.role : "";
  target.restrictedAt = restrict ? new Date().toISOString() : "";
  await target.save();

  await addNotification({
    recipientEmail: target.email,
    type: restrict ? "ACCOUNT_RESTRICTED" : "RESTRICTION_REMOVED",
    title: restrict ? "Account Restricted" : "Account Restriction Removed",
    message: restrict
      ? `Restricted by ${req.user.name}: ${reason}`
      : `Your account restriction was lifted by ${req.user.name}.`,
  });

  await addActivity({
    userEmail: req.user.email,
    userName: req.user.name,
    userRole: req.user.role,
    action: restrict ? "USER_RESTRICTED" : "USER_UNRESTRICTED",
    title: `${target.name} (${target.email})`,
    details: restrict ? `Reason: ${reason}` : "Restriction lifted.",
  });

  res.json({
    message: restrict
      ? `Restricted "${target.name}" (${reason}).`
      : `Removed restriction from "${target.name}".`,
  });
});

app.delete("/api/users/:id", authMiddleware, async (req, res) => {
  if (!req.isEffectiveOwner) {
    return res.status(403).json({ message: "Only Owner can ban and delete accounts." });
  }
  const target = await User.findById(req.params.id);
  if (!target) return res.status(404).json({ message: "User not found." });
  if (target.role === "owner") return res.status(400).json({ message: "Owner account cannot be deleted." });

  const reason = String(req.body?.reason || "").trim();
  await User.findByIdAndDelete(req.params.id);

  for (const [tok, em] of sessions.entries()) {
    if (em.toLowerCase() === target.email.toLowerCase()) sessions.delete(tok);
  }
  persistSessions();

  await addActivity({
    userEmail: req.user.email,
    userName: req.user.name,
    userRole: req.user.role,
    action: "USER_BANNED_DELETED",
    title: `Banned & Deleted ${target.name}`,
    details: `Reason: ${reason}`,
  });

  res.json({ message: `Banned and deleted "${target.name}".` });
});

app.get("/api/items", async (req, res) => {
  const items = await Item.find().sort({ createdAt: -1 });
  res.json(items);
});

app.post("/api/items", authMiddleware, async (req, res) => {
  try {
    if (req.user.isRestricted && req.user.role !== "owner") {
      return res.status(403).json({ message: "Your account is restricted." });
    }
    const isDirectOwner = req.user.role === "owner" || Boolean(req.user.actingAsOwnerWhenAbsent);
    const isAdminUser = req.user.role === "admin";
    if (!isDirectOwner && !isAdminUser) {
      return res.status(403).json({ message: "Only Admin or Owner can submit products." });
    }

    const title = String(req.body.title || "").trim();
    const category = String(req.body.category || "General").trim() || "General";
    const price = Number(req.body.price);
    const qty = Math.max(0, Number(req.body.qty ?? 1));
    const maxOrderPerUser = Math.max(0, Number(req.body.maxOrderPerUser ?? 0));
    const addMode = req.body.addMode === "replace" ? "replace" : "append";

    if (!title) {
      return res.status(400).json({ message: "Product title is required." });
    }
    if (Number.isNaN(price) || price < 0) {
      return res.status(400).json({ message: "Valid non-negative price is required." });
    }

    const uniqueCode = await generateNextUniqueIncrementalCode(category, req.body.code);

    const payload = {
      title,
      code: uniqueCode,
      category,
      price,
      qty,
      maxOrderPerUser,
      createdByName: req.user.name || req.user.email,
      createdByEmail: req.user.email,
    };

    if (!isDirectOwner) {
      const pendingReq = await ProductRequest.create({
        requestType: "single",
        addMode,
        itemsData: [payload],
        submittedByName: req.user.name || req.user.email,
        submittedByEmail: req.user.email,
        submittedByRole: req.user.role,
        status: "pending",
      });

      if (typeof sendRoleNotification === "function") {
        await sendRoleNotification({
          title: "Owner Approval Needed: New Product",
          message: "Admin " + (req.user.name || req.user.email) + ' queued "' + title + '" (' + uniqueCode + ", Qty: " + qty + ") - waiting for Owner approval.",
          type: "product_approval",
          includeAdmins: false,
        });
      }

      return res.status(202).json({
        pendingApproval: true,
        message: 'Admin cannot add directly without Owner approval. "' + title + '" (' + uniqueCode + ") is queued for Owner approval.",
        request: pendingReq,
      });
    }

    if (addMode === "replace") {
      await Item.deleteMany({});
    }

    const created = await Item.create(payload);
    return res.status(201).json(created);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

app.post("/api/items/bulk", authMiddleware, async (req, res) => {
  try {
    if (req.user.isRestricted && req.user.role !== "owner") {
      return res.status(403).json({ message: "Your account is restricted." });
    }
    const isDirectOwner = req.user.role === "owner" || Boolean(req.user.actingAsOwnerWhenAbsent);
    const isAdminUser = req.user.role === "admin";
    if (!isDirectOwner && !isAdminUser) {
      return res.status(403).json({ message: "Only Admin or Owner can submit products." });
    }

    const rawList = Array.isArray(req.body.items) ? req.body.items : [];
    const addMode = req.body.addMode === "replace" ? "replace" : "append";
    if (!rawList.length) {
      return res.status(400).json({ message: "No items provided for batch import." });
    }

    const usedCodes = new Set();
    const prepared = [];

    for (let i = 0; i < rawList.length; i++) {
      const row = rawList[i];
      const cat = String(row.category || "General").trim() || "General";
      const codeVal = await generateNextUniqueIncrementalCode(cat, row.code, usedCodes);
      prepared.push({
        title: String(row.title || "Item " + (i + 1)).trim(),
        code: codeVal,
        category: cat,
        price: Math.max(0, Number(row.price) || 0),
        qty: Math.max(0, Number(row.qty ?? 1)),
        maxOrderPerUser: Math.max(0, Number(row.maxOrderPerUser ?? 0)),
        createdByName: req.user.name || req.user.email,
        createdByEmail: req.user.email,
      });
    }

    if (!isDirectOwner) {
      const pendingReq = await ProductRequest.create({
        requestType: "bulk",
        addMode,
        itemsData: prepared,
        submittedByName: req.user.name || req.user.email,
        submittedByEmail: req.user.email,
        submittedByRole: req.user.role,
        status: "pending",
      });

      return res.status(202).json({
        pendingApproval: true,
        count: prepared.length,
        message: "Admin cannot add directly without Owner approval. " + prepared.length + " item(s) queued for Owner approval.",
        request: pendingReq,
      });
    }

    if (addMode === "replace") {
      await Item.deleteMany({});
    }

    const inserted = await Item.insertMany(prepared);
    return res.status(201).json({ count: inserted.length, items: inserted });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

app.post("/api/items/organize-categories", authMiddleware, async (req, res) => {
  if ((!["owner", "admin"].includes(req.user.role) && !req.isEffectiveOwner) || req.user.isRestricted) {
    return res.status(403).json({ message: "Only Approved Admin or Owner can organize categories." });
  }
  await Item.updateMany({ category: { $in: [null, ""] } }, { category: "General" });
  res.json({ message: "Categories organized." });
});

app.patch("/api/items/:id", authMiddleware, async (req, res) => {
  if ((!["owner", "admin"].includes(req.user.role) && !req.isEffectiveOwner) || req.user.isRestricted) {
    return res.status(403).json({ message: "Only Approved Admin or Owner can edit or reduce stock." });
  }
  const item = await Item.findById(req.params.id);
  if (!item) return res.status(404).json({ message: "Item not found." });

  const prevQty = Number(item.qty || 0);
  if (req.body.title !== undefined) item.title = String(req.body.title).trim();
  if (req.body.code !== undefined) item.code = String(req.body.code).trim();
  if (req.body.category !== undefined) item.category = String(req.body.category).trim();
  if (req.body.price !== undefined) item.price = Math.max(0, Number(req.body.price) || 0);
  if (req.body.qty !== undefined) item.qty = Math.max(0, Number(req.body.qty) || 0);
  if (req.body.maxOrderPerUser !== undefined) {
    item.maxOrderPerUser = Math.max(0, Number(req.body.maxOrderPerUser) || 0);
  }
  await item.save();

  const nextQty = Number(item.qty || 0);
  const actionLabel = nextQty < prevQty ? "STOCK_REDUCED" : "ITEM_UPDATED";

  await addActivity({
    userEmail: req.user.email,
    userName: req.user.name,
    userRole: req.user.role,
    action: actionLabel,
    title: `${item.title} (${prevQty} -> ${nextQty} units)`,
    details: `Price: $${item.price.toFixed(2)}, Category: ${item.category}`,
  });

  if (nextQty !== prevQty) {
    await checkStockAlerts(item, req.user);
  }

  res.json(item);
});

app.delete("/api/items/:id", authMiddleware, async (req, res) => {
  if ((!["owner", "admin"].includes(req.user.role) && !req.isEffectiveOwner) || req.user.isRestricted) {
    return res.status(403).json({ message: "Only Approved Admin or Owner can delete items." });
  }
  const removed = await Item.findByIdAndDelete(req.params.id);
  if (!removed) return res.status(404).json({ message: "Item not found." });

  await addActivity({
    userEmail: req.user.email,
    userName: req.user.name,
    userRole: req.user.role,
    action: "ITEM_DELETED",
    title: `${removed.title} (${removed.code})`,
    details: `Deleted from ${removed.category}`,
  });

  res.json({ message: `Deleted "${removed.title}".` });
});

app.get("/api/orders", authMiddleware, async (req, res) => {
  try {
    const canSeeAll = req.user.role === "owner" || req.user.role === "admin" || Boolean(req.user.actingAsOwnerWhenAbsent);
    const filter = canSeeAll ? {} : { customerEmail: req.user.email };
    const orders = await Order.find(filter).sort({ createdAt: -1 }).lean();
    res.json(orders);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Single order OR multi-item Cart Order -> creates 1 order & 1 notification per order
app.post("/api/orders", authMiddleware, async (req, res) => {
  try {
    if (req.user.isRestricted && req.user.role !== "owner") {
      return res.status(403).json({
        message: "Your account is restricted (" + (req.user.restrictionReason || "No reason specified") + "). You cannot place orders.",
      });
    }

    const rawCart = Array.isArray(req.body.cartItems) ? req.body.cartItems : [];
    const normalizedLines = [];

    if (rawCart.length > 0) {
      for (const entry of rawCart) {
        const lineQty = Number(entry?.qty);
        if (!entry?.itemId || Number.isNaN(lineQty) || lineQty <= 0 || !Number.isInteger(lineQty)) {
          return res.status(400).json({ message: "Each cart item must have a valid whole quantity (1 or more)." });
        }
        normalizedLines.push({ itemId: String(entry.itemId), qty: lineQty });
      }
    } else {
      const singleQty = Number(req.body.qty);
      if (!req.body.itemId || Number.isNaN(singleQty) || singleQty <= 0 || !Number.isInteger(singleQty)) {
        return res.status(400).json({ message: "Please provide a valid item and whole quantity (1 or more)." });
      }
      normalizedLines.push({ itemId: String(req.body.itemId), qty: singleQty });
    }

    const preparedLines = [];
    for (const line of normalizedLines) {
      const item = await Item.findById(line.itemId);
      if (!item) {
        return res.status(404).json({ message: "One of the ordered items was not found." });
      }
      const availableStock = Number(item.qty || 0);
      if (availableStock <= 0) {
        return res.status(400).json({
          message: 'This order is low — "' + item.title + '" is out of stock (0 left), restocking soon.',
        });
      }
      if (line.qty > availableStock) {
        return res.status(400).json({
          message: "Insufficient stock for \"" + item.title + "\". Max you can order right now is " + availableStock + " unit(s). Please adjust your quantity.",
        });
      }
      const perUserLimit = Number(item.maxOrderPerUser || 0);
      if (perUserLimit > 0) {
        const existingOrdersForUser = await Order.find({
          itemId: item._id,
          customerEmail: req.user.email,
          status: { $ne: "rejected" },
        });
        const alreadyOrderedQty = existingOrdersForUser.reduce((sum, o) => sum + Number(o.qty || 0), 0);
        const remainingAllowed = Math.max(0, perUserLimit - alreadyOrderedQty);
        if (remainingAllowed <= 0) {
          return res.status(400).json({
            message: 'Order limit reached for "' + item.title + '" (max ' + perUserLimit + " per user).",
          });
        }
        if (line.qty > remainingAllowed) {
          return res.status(400).json({
            message: 'You can order at most ' + remainingAllowed + ' more unit(s) of "' + item.title + '" (limit: ' + perUserLimit + "/user).",
          });
        }
      }
      const unitPrice = Number(item.price || 0);
      preparedLines.push({
        item,
        itemId: item._id,
        itemTitle: item.title,
        itemCode: item.code,
        unitPrice,
        qty: line.qty,
        lineTotal: Number((unitPrice * line.qty).toFixed(2)),
      });
    }

    for (const pLine of preparedLines) {
      pLine.item.qty = Math.max(0, Number(pLine.item.qty || 0) - pLine.qty);
      await pLine.item.save();
    }

    const totalUnits = preparedLines.reduce((sum, l) => sum + l.qty, 0);
    const totalPrice = Number(preparedLines.reduce((sum, l) => sum + l.lineTotal, 0).toFixed(2));
    const isCartOrder = preparedLines.length > 1;
    const orderCode = "ORD-" + Date.now().toString().slice(-6);
    const summaryText = preparedLines.map((l) => l.qty + "x " + l.itemTitle).join(", ");
    const confirmationMsg = "Thank you for placing your order! Order " + orderCode + " (" + summaryText + ", Total: $" + totalPrice.toFixed(2) + ") will be approved shortly and delivered/received soon.";

    const createdOrder = await Order.create({
      orderCode,
      isCartOrder,
      stockReserved: true,
      items: preparedLines.map((l) => ({
        itemId: l.itemId,
        itemTitle: l.itemTitle,
        itemCode: l.itemCode,
        unitPrice: l.unitPrice,
        qty: l.qty,
        lineTotal: l.lineTotal,
      })),
      itemId: preparedLines[0].itemId,
      itemTitle: isCartOrder
        ? "Cart (" + preparedLines.length + " items • " + totalUnits + " units)"
        : preparedLines[0].itemTitle,
      itemCode: isCartOrder ? "CART-" + preparedLines.length : preparedLines[0].itemCode,
      unitPrice: isCartOrder ? Number((totalPrice / Math.max(1, totalUnits)).toFixed(2)) : preparedLines[0].unitPrice,
      qty: totalUnits,
      totalPrice,
      customerName: req.user.name || req.user.email.split("@")[0],
      customerEmail: req.user.email,
      status: "pending",
      statusReason: confirmationMsg,
    });

    if (typeof sendRoleNotification === "function") {
      await sendRoleNotification({
        title: "Order Placed — " + orderCode,
        message: confirmationMsg,
        type: "order_placed",
        targetCustomerEmail: req.user.email,
        includeAdmins: true,
      });
    }

    res.status(201).json({
      message: confirmationMsg,
      order: createdOrder,
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

app.post("/api/orders/:id/approve", authMiddleware, async (req, res) => {
  if ((!["owner", "admin"].includes(req.user.role) && !req.isEffectiveOwner) || req.user.isRestricted) {
    return res.status(403).json({ message: "Only Approved Admin or Owner can approve orders." });
  }
  const order = await Order.findById(req.params.id);
  if (!order) return res.status(404).json({ message: "Order not found." });

  order.status = "approved";
  order.approvedByName = req.user.name;
  order.approvedByEmail = req.user.email;
  order.approvedAt = new Date().toISOString();
  await order.save();

  await addNotification({
    recipientEmail: order.customerEmail,
    type: "ORDER_APPROVED",
    title: `Order Approved: ${order.orderCode} ($${Number(order.totalPrice || 0).toFixed(2)})`,
    message: `Your order ${order.orderCode} (Total: $${Number(order.totalPrice || 0).toFixed(2)}) was approved by ${req.user.name}. Ready for payment/completion.`,
    linkId: String(order._id),
  });

  res.json({ message: `Approved order ${order.orderCode} by ${req.user.name}.` });
});

app.post("/api/orders/:id/reject", authMiddleware, async (req, res) => {
  if ((!["owner", "admin"].includes(req.user.role) && !req.isEffectiveOwner) || req.user.isRestricted) {
    return res.status(403).json({ message: "Only Approved Admin or Owner can decline orders." });
  }
  const order = await Order.findById(req.params.id);
  if (!order) return res.status(404).json({ message: "Order not found." });

  order.status = "rejected";
  await order.save();

  await addNotification({
    recipientEmail: order.customerEmail,
    type: "ORDER_DECLINED",
    title: `Order Declined: ${order.orderCode}`,
    message: `Your order ${order.orderCode} was declined by ${req.user.name}.`,
    linkId: String(order._id),
  });

  res.json({ message: `Declined order ${order.orderCode}.` });
});

app.post("/api/orders/:id/sell", authMiddleware, async (req, res) => {
  if ((!["owner", "admin"].includes(req.user.role) && !req.isEffectiveOwner) || req.user.isRestricted) {
    return res.status(403).json({ message: "Only Approved Admin or Owner can complete sales." });
  }
  const order = await Order.findById(req.params.id);
  if (!order) return res.status(404).json({ message: "Order not found." });
  if (order.status === "sold") {
    return res.status(400).json({ message: "Order is already paid & sold." });
  }

  const lineList =
    Array.isArray(order.items) && order.items.length > 0
      ? order.items
      : [
          {
            itemId: order.itemId,
            itemTitle: order.itemTitle,
            itemCode: order.itemCode,
            qty: Number(order.qty || 1),
            unitPrice: Number(order.unitPrice || 0),
            lineTotal: Number(order.totalPrice || 0),
          },
        ];

  const loadedItems = [];
  for (const line of lineList) {
    const item = await Item.findById(line.itemId);
    if (!item || Number(item.qty || 0) < Number(line.qty || 0)) {
      return res.status(400).json({
        message: `Insufficient stock for "${line.itemTitle}" (${item ? item.qty : 0} left).`,
      });
    }
    loadedItems.push({ item, line });
  }

  for (const { item, line } of loadedItems) {
    item.qty = Number(item.qty || 0) - Number(line.qty || 0);
    await item.save();
  }

  const effectiveRoleLabel = req.isEffectiveOwner && req.user.role !== "owner" ? "acting_owner" : req.user.role;
  const totalBillAmount = lineList.reduce(
    (sum, l) => sum + Number(l.lineTotal ?? Number(l.unitPrice || 0) * Number(l.qty || 0)),
    0
  );
  const totalUnitsSold = lineList.reduce((sum, l) => sum + Number(l.qty || 0), 0);

  order.status = "sold";
  order.totalPrice = totalBillAmount;
  order.soldByName = req.user.name;
  order.soldByEmail = req.user.email;
  order.soldAt = new Date().toISOString();
  await order.save();

  const receipt = await Receipt.create({
    receiptNumber: `RCP-${Date.now().toString().slice(-6)}`,
    orderCode: order.orderCode,
    isCartReceipt: Boolean(order.isCartOrder || lineList.length > 1),
    items: lineList.map((l) => ({
      itemId: l.itemId,
      itemTitle: l.itemTitle,
      itemCode: l.itemCode,
      qty: Number(l.qty || 0),
      unitPrice: Number(l.unitPrice || 0),
      lineTotal: Number(l.lineTotal ?? Number(l.unitPrice || 0) * Number(l.qty || 0)),
    })),
    itemTitle: order.itemTitle,
    itemCode: order.itemCode,
    qty: totalUnitsSold,
    unitPrice: lineList.length === 1 ? lineList[0].unitPrice : totalBillAmount,
    totalAmount: totalBillAmount,
    customerName: order.customerName,
    customerEmail: order.customerEmail,
    soldByName: req.user.name,
    soldByEmail: req.user.email,
    soldByRole: effectiveRoleLabel,
    approvedByName: order.approvedByName || req.user.name,
    soldAt: order.soldAt,
  });

  await addNotification({
    recipientEmail: order.customerEmail,
    type: "RECEIPT_ISSUED",
    title: `Bill & Receipt Issued: ${receipt.receiptNumber} — $${totalBillAmount.toFixed(2)}`,
    message: `Payment completed for ${order.orderCode} (${lineList.length} item line(s), Total: $${totalBillAmount.toFixed(2)}) by ${req.user.name}.`,
    linkId: String(receipt._id),
  });

  if (req.user.role !== "owner") {
    await addNotification({
      recipientRole: "owner",
      type: "SALE_COMPLETED",
      title: `Paid & Sold by ${req.user.name} (${receipt.receiptNumber}) — $${totalBillAmount.toFixed(2)}`,
      message: `${req.user.name} completed sale ${order.orderCode} to ${order.customerName} (Total: $${totalBillAmount.toFixed(2)}).`,
      linkId: String(receipt._id),
    });
  }

  await addActivity({
    userEmail: order.customerEmail,
    userName: order.customerName,
    userRole: "user",
    action: "ITEM_AND_BILL_RECEIVED",
    title: `Paid & Received Bill ${receipt.receiptNumber} ($${totalBillAmount.toFixed(2)})`,
    details: lineList.map((l) => `${l.itemTitle} x${l.qty} ($${Number(l.lineTotal || 0).toFixed(2)})`).join(", "),
  });

  await addActivity({
    userEmail: req.user.email,
    userName: req.user.name,
    userRole: req.user.role,
    action: "SALE_AND_BILL_ISSUED",
    title: `Completed Sale ${order.orderCode} (${receipt.receiptNumber}) — $${totalBillAmount.toFixed(2)}`,
    details: `Customer: ${order.customerName} - Total Bill: $${totalBillAmount.toFixed(2)}`,
  });

  for (const { item } of loadedItems) {
    await checkStockAlerts(item, req.user, order.customerName, receipt.receiptNumber);
  }

  res.json({
    receipt,
    message: `Payment completed & Bill ${receipt.receiptNumber} issued! Total: $${totalBillAmount.toFixed(2)}.`,
  });
});

app.get("/api/receipts", authMiddleware, async (req, res) => {
  if (req.isEffectiveOwner || req.user.role === "owner") {
    return res.json(await Receipt.find().sort({ soldAt: -1 }));
  }
  if (req.user.role === "admin") {
    return res.json(
      await Receipt.find({ soldByEmail: req.user.email.toLowerCase() }).sort({ soldAt: -1 })
    );
  }
  return res.json(
    await Receipt.find({ customerEmail: req.user.email.toLowerCase() }).sort({ soldAt: -1 })
  );
});

app.get("/api/stock-reports", authMiddleware, async (req, res) => {
  if (!req.isEffectiveOwner) {
    return res.status(403).json({ message: "Only Owner can view stock reports." });
  }
  res.json(await StockReport.find().sort({ createdAt: -1 }));
});

app.post("/api/stock-reports/:id/acknowledge", authMiddleware, async (req, res) => {
  if (!req.isEffectiveOwner) {
    return res.status(403).json({ message: "Only Owner can acknowledge reports." });
  }
  await StockReport.findByIdAndUpdate(req.params.id, { acknowledged: true });
  res.json({ message: "Stock report marked as reviewed." });
});

mongoose
  .connect(MONGO_URI)
  .then(() => {
    console.log(`Connected to MongoDB at ${MONGO_URI}`);
    
app.get("/api/owner/admin-report", authMiddleware, async (req, res) => {
  try {
    const isOwnerView = req.user.role === "owner" || Boolean(req.user.actingAsOwnerWhenAbsent);
    if (!isOwnerView) {
      return res.status(403).json({ message: "Only Owner can view detailed Admin performance reports." });
    }

    const allOrders = await Order.find({}).sort({ createdAt: -1 }).lean();
    const adminMap = new Map();

    for (const ord of allOrders) {
      const statusLower = String(ord.status || "pending").toLowerCase();
      const actorName = ord.handledByName || (statusLower === "pending" ? "Unassigned (Pending Queue)" : "Previous Admin");
      const actorEmail = ord.handledByEmail || "system-history";
      const actorRole = ord.handledByRole || "admin";
      const actionTime = ord.handledAt || ord.createdAt || new Date();
      const dtObj = new Date(actionTime);
      const dayKey = dtObj.toISOString().slice(0, 10);
      const timeLabel = dtObj.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit", second: "2-digit" });

      const key = actorEmail + "::" + dayKey;
      if (!adminMap.has(key)) {
        adminMap.set(key, {
          adminName: actorName,
          adminEmail: actorEmail,
          adminRole: actorRole,
          date: dayKey,
          ordersCount: 0,
          acceptedCount: 0,
          rejectedCount: 0,
          pendingCount: 0,
          unitsSold: 0,
          totalSales: 0,
          entries: [],
        });
      }

      const bucket = adminMap.get(key);
      bucket.ordersCount += 1;
      if (statusLower === "approved" || statusLower === "completed") {
        bucket.acceptedCount += 1;
        bucket.unitsSold += Number(ord.qty || 0);
        bucket.totalSales = Number((bucket.totalSales + Number(ord.totalPrice || 0)).toFixed(2));
      } else if (statusLower === "rejected") {
        bucket.rejectedCount += 1;
      } else {
        bucket.pendingCount += 1;
      }

      const soldItemsDetail = Array.isArray(ord.items) && ord.items.length > 0
        ? ord.items.map((x) => x.qty + "x " + x.itemTitle + " (" + (x.itemCode || "SKU") + ") @ $" + Number(x.unitPrice || 0).toFixed(2)).join(", ")
        : (ord.qty || 1) + "x " + (ord.itemTitle || "Item") + " (" + (ord.itemCode || "SKU") + ") @ $" + Number(ord.unitPrice || 0).toFixed(2);

      bucket.entries.push({
        orderId: ord._id,
        orderCode: ord.orderCode || "ORD",
        customerName: ord.customerName || ord.customerEmail,
        customerEmail: ord.customerEmail,
        status: statusLower,
        soldItems: soldItemsDetail,
        units: Number(ord.qty || 0),
        amount: Number(ord.totalPrice || 0),
        time: timeLabel,
        timestamp: dtObj.toISOString(),
      });
    }

    const reportRows = Array.from(adminMap.values()).sort((a, b) => {
      if (a.date !== b.date) return b.date.localeCompare(a.date);
      return b.totalSales - a.totalSales;
    });

    const summary = {
      totalTrackedOrders: allOrders.length,
      totalCompletedSales: Number(
        allOrders
          .filter((o) => ["approved", "completed"].includes(String(o.status || "").toLowerCase()))
          .reduce((acc, o) => acc + Number(o.totalPrice || 0), 0)
          .toFixed(2)
      ),
      totalPendingOrders: allOrders.filter((o) => String(o.status || "pending").toLowerCase() === "pending").length,
    };

    res.json({ summary, rows: reportRows });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});


app.post("/api/orders/:id/insufficient-notice", authMiddleware, async (req, res) => {
  try {
    const canManage = req.user.role === "owner" || req.user.role === "admin" || Boolean(req.user.actingAsOwnerWhenAbsent);
    if (!canManage) {
      return res.status(403).json({ message: "Only Admin or Owner can send stock availability notices." });
    }
    const order = await Order.findById(req.params.id);
    if (!order) {
      return res.status(404).json({ message: "Order not found." });
    }

    let maxCanOrder = 0;
    let itemTitle = order.itemTitle || "Item";
    if (order.itemId) {
      const it = await Item.findById(order.itemId).lean();
      if (it) {
        itemTitle = it.title || itemTitle;
        maxCanOrder = Math.max(0, Number(it.qty || 0));
      }
    }

    const customNote = String(req.body.note || "").trim();
    const userAnnouncement = customNote
      ? customNote + " (Available max to order right now: " + maxCanOrder + " unit(s) for " + itemTitle + ".)"
      : maxCanOrder > 0
      ? 'Stock is insufficient for your full requested quantity of "' + itemTitle + '". You can adjust and order up to ' + maxCanOrder + " unit(s) right now."
      : 'Stock is currently 0 for "' + itemTitle + '". Please wait for restocking — this order is not rejected yet, adjust or wait for restock.';

    order.statusReason = userAnnouncement;
    order.handledByName = req.user.name || req.user.email;
    order.handledByEmail = req.user.email;
    order.handledByRole = req.user.role;
    order.handledAt = new Date();
    await order.save();

    if (typeof sendRoleNotification === "function") {
      await sendRoleNotification({
        title: "Stock Notice for Order " + order.orderCode + " (Adjust Qty)",
        message: userAnnouncement,
        type: "stock_adjustment_notice",
        targetCustomerEmail: order.customerEmail,
        includeAdmins: false,
      });
    }

    res.json({
      message: "Announced available quantity (" + maxCanOrder + " max) to user without rejecting the order.",
      maxCanOrder,
      order,
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

app.listen(PORT, () => {
      console.log(`Abian Store Backend running on http://127.0.0.1:${PORT}`);
    });
  })
  .catch((err) => {
    console.error("MongoDB connection error:", err.message);
  });
