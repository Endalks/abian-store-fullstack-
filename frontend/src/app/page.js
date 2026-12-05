"use client";

import { useEffect, useMemo, useState } from "react";

const API = "http://127.0.0.1:5000/api";
const BASE_CATEGORIES = [
  "Electronics",
  "Accessories",
  "Office",
  "Clothing",
  "Food & Beverage",
  "General",
];

const GRAPH_COLORS = [
  "from-indigo-500 to-blue-500",
  "from-purple-500 to-pink-500",
  "from-emerald-500 to-teal-400",
  "from-amber-500 to-orange-500",
  "from-cyan-500 to-sky-400",
  "from-rose-500 to-red-400",
];

const CSV_TEMPLATE = [
  "Wireless Mouse, ACC-101, 25, 15, Accessories",
  "USB-C Hub, ACC-102, 45, 8, Accessories",
  "LED Monitor, ELC-201, 280, 5, Electronics",
  "Desk Lamp, OFC-301, 38, 10, Office",
].join("\n");

function normalizeCategory(rawCat) {
  const cleaned = String(rawCat || "").trim();
  if (!cleaned) return "General";
  const matched = BASE_CATEGORIES.find((c) => c.toLowerCase() === cleaned.toLowerCase());
  return matched || cleaned;
}

function formatDateTime(isoString) {
  if (!isoString) return "--";
  const d = new Date(isoString);
  if (Number.isNaN(d.getTime())) return "--";
  return d.toLocaleString("en-US", {
    year: "numeric",
    month: "short",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
}

function roleBadgeClass(r) {
  if (r === "owner") return "bg-fuchsia-500/20 text-fuchsia-300 border-fuchsia-500/40";
  if (r === "admin") return "bg-amber-500/15 text-amber-300 border-amber-500/30";
  if (r === "pending_admin") return "bg-orange-500/20 text-orange-300 border-orange-500/40";
  return "bg-sky-500/15 text-sky-300 border-sky-500/30";
}

function orderStatusBadge(status) {
  if (status === "sold") return "bg-emerald-500/20 text-emerald-300 border-emerald-500/40";
  if (status === "approved") return "bg-indigo-500/20 text-indigo-300 border-indigo-500/40";
  if (status === "rejected") return "bg-rose-500/20 text-rose-300 border-rose-500/40";
  return "bg-amber-500/20 text-amber-300 border-amber-500/40";
}

async function readJson(res) {
  const txt = await res.text();
  try {
    return JSON.parse(txt);
  } catch {
    throw new Error("HTTP " + res.status + " -> " + txt.slice(0, 120));
  }
}

export default function Page() {
  useEffect(() => {
    if (typeof document !== "undefined") {
      document.title = "Store Command";
    }
  }, []);

  const [authMode, setAuthMode] = useState("login");

  const [showForgotBox, setShowForgotBox] = useState(false);
  const [forgotCurrentEmail, setForgotCurrentEmail] = useState("");
  const [forgotOwnerKey, setForgotOwnerKey] = useState("");
  const [forgotNewEmail, setForgotNewEmail] = useState("");
  const [forgotNewPassword, setForgotNewPassword] = useState("");

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [ownerKey, setOwnerKey] = useState("");
  const [requestAdmin, setRequestAdmin] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const [token, setToken] = useState("");
  const [user, setUser] = useState(null);
  const [ownerRegistered, setOwnerRegistered] = useState(false);
  const [ownerPresent, setOwnerPresent] = useState(false);

  const [allUsers, setAllUsers] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);
  const [myActivity, setMyActivity] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [orders, setOrders] = useState([]);
  const [receipts, setReceipts] = useState([]);
  const [stockReports, setStockReports] = useState([]);
  const [productRequests, setProductRequests] = useState([]);
  const [adminReportData, setAdminReportData] = useState({ summary: { totalTrackedOrders: 0, totalCompletedSales: 0, totalPendingOrders: 0 }, rows: [] });
  const [showAdminReportPanel, setShowAdminReportPanel] = useState(false);
  const [showProductApprovalsPanel, setShowProductApprovalsPanel] = useState(false);
  const [addMode, setAddMode] = useState("append");

  const [cart, setCart] = useState([]);
  const [showCartDrawer, setShowCartDrawer] = useState(false);
  const [submittingCart, setSubmittingCart] = useState(false);

  const [showNotificationsPanel, setShowNotificationsPanel] = useState(false);
  const [showMyActivityPanel, setShowMyActivityPanel] = useState(false);
  const [showUsersPanel, setShowUsersPanel] = useState(false);
  const [showAuditPanel, setShowAuditPanel] = useState(false);
  const [showSalesReportPanel, setShowSalesReportPanel] = useState(false);
  const [showStockReportPanel, setShowStockReportPanel] = useState(false);

  const [ordersMinimized, setOrdersMinimized] = useState(false);
  const [receiptsMinimized, setReceiptsMinimized] = useState(false);
  const [recentMinimized, setRecentMinimized] = useState(true);

  const [userSearch, setUserSearch] = useState("");
  const [logSearch, setLogSearch] = useState("");
  const [myActivitySearch, setMyActivitySearch] = useState("");
  const [salesSearch, setSalesSearch] = useState("");
  const [stockReportFilter, setStockReportFilter] = useState("all");

  const [restrictReasonMap, setRestrictReasonMap] = useState({});
  const [banReasonMap, setBanReasonMap] = useState({});
  const [banApprovedMap, setBanApprovedMap] = useState({});

  const [showAnalyticsPanel, setShowAnalyticsPanel] = useState(false);
  const [recentCleared, setRecentCleared] = useState(false);

  const [showCsvModal, setShowCsvModal] = useState(false);
  const [csvCategory, setCsvCategory] = useState("All");
  const [csvStockFilter, setCsvStockFilter] = useState("all");
  const [csvSortBy, setCsvSortBy] = useState("category");

  const [showProfileModal, setShowProfileModal] = useState(false);
  const [profileName, setProfileName] = useState("");
  const [profileEmail, setProfileEmail] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");

  const [items, setItems] = useState([]);
  const [search, setSearch] = useState("");
  const [stockFilter, setStockFilter] = useState("all");
  const [sortBy, setSortBy] = useState("newest");
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [viewMode, setViewMode] = useState("grouped");
  const [graphMetric, setGraphMetric] = useState("items");

  const [orderQtyMap, setOrderQtyMap] = useState({});

  const [title, setTitle] = useState("");
  const [code, setCode] = useState("");
  const [category, setCategory] = useState("Electronics");
  const [customCategory, setCustomCategory] = useState("");
  const [price, setPrice] = useState("");
  const [qty, setQty] = useState("");
  const [maxOrderPerUser, setMaxOrderPerUser] = useState("");

  const [bulkOpen, setBulkOpen] = useState(true);
  const [bulkDefaultCategory, setBulkDefaultCategory] = useState("Auto");
  const [bulkCustomCategory, setBulkCustomCategory] = useState("");
  const [bulkText, setBulkText] = useState("");

  const [editingId, setEditingId] = useState(null);
  const [editForm, setEditForm] = useState({
    title: "",
    code: "",
    category: "General",
    customCategory: "",
    price: "",
    qty: "",
    maxOrderPerUser: "0",
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const isOwner = Boolean(user && user.role === "owner");
  const isApprovedAdmin = Boolean(user && user.role === "admin");
  const isPendingAdmin = Boolean(user && user.role === "pending_admin");
  const isCurrentUserRestricted = Boolean(user && user.isRestricted && user.role !== "owner");

  const isActingOwner = Boolean(
    user &&
      user.role === "admin" &&
      !user.isRestricted &&
      Boolean(user.actingAsOwnerWhenAbsent) &&
      !ownerPresent
  );
  const hasOwnerControl = Boolean(isOwner || isActingOwner);

  const cartTotalAmount = useMemo(
    () => cart.reduce((sum, entry) => sum + Number(entry.unitPrice || 0) * Number(entry.qty || 0), 0),
    [cart]
  );

  const cartTotalUnits = useMemo(
    () => cart.reduce((sum, entry) => sum + Number(entry.qty || 0), 0),
    [cart]
  );

  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(""), 4500);
    return () => clearTimeout(timer);
  }, [notice]);

  useEffect(() => {
    if (!error) return;
    const timer = setTimeout(() => setError(""), 6500);
    return () => clearTimeout(timer);
  }, [error]);

  useEffect(() => {
    loadItems();
    fetchOwnerStatus();
    try {
      const savedToken = localStorage.getItem("abian_store_token");
      const savedUserRaw = localStorage.getItem("abian_store_user");
      if (savedToken && savedUserRaw) {
        const parsedUser = JSON.parse(savedUserRaw);
        setToken(savedToken);
        setUser(parsedUser);
        refreshRoleData(savedToken, parsedUser);
      }
    } catch {}
  }, []);

  useEffect(() => {
    if (!token || !user) return;
    const sendHeartbeat = async () => {
      try {
        const res = await fetch(API + "/system/heartbeat", {
          method: "POST",
          headers: { Authorization: "Bearer " + token },
        });
        if (res.status === 401) {
          localStorage.removeItem("abian_store_token");
          localStorage.removeItem("abian_store_user");
          setToken("");
          setUser(null);
          return;
        }
        if (res.ok) {
          const data = await res.json();
          setOwnerRegistered(Boolean(data.ownerRegistered));
          setOwnerPresent(Boolean(data.ownerPresent));
          if (data.user) {
            setUser(data.user);
            localStorage.setItem("abian_store_user", JSON.stringify(data.user));
          }
          await Promise.all([
            loadItems(),
            loadOrders(token),
            loadReceipts(token),
            loadNotifications(token),
            loadMyActivity(token),
          ]);
          if (data.user?.role === "owner" || data.effectiveOwner) {
            await loadUsers(token, data.effectiveOwner ? "owner" : data.user?.role);
          }
        }
      } catch {}
    };
    sendHeartbeat();
    const interval = setInterval(sendHeartbeat, 5000);
    return () => clearInterval(interval);
  }, [token, user?.email, user?.role]);

  async function fetchOwnerStatus() {
    try {
      const res = await fetch(API + "/system/owner-status");
      if (res.ok) {
        const data = await res.json();
        setOwnerRegistered(Boolean(data.ownerRegistered));
        setOwnerPresent(Boolean(data.ownerPresent));
      }
    } catch {}
  }

  async function loadItems() {
    try {
      const res = await fetch(API + "/items");
      const data = await readJson(res);
      if (!res.ok) throw new Error(data.message || "Failed to fetch items");
      const list = Array.isArray(data) ? data : [];
      setItems(list.map((item) => ({ ...item, category: normalizeCategory(item.category) })));
    } catch (e) {
      setError(e.message);
    }
  }

  async function loadNotifications(authToken) {
    try {
      const res = await fetch(API + "/notifications", {
        headers: { Authorization: "Bearer " + authToken },
      });
      if (!res.ok) return;
      const data = await readJson(res);
      setNotifications(Array.isArray(data) ? data : []);
    } catch {}
  }

  async function loadMyActivity(authToken) {
    try {
      const res = await fetch(API + "/my-activity", {
        headers: { Authorization: "Bearer " + authToken },
      });
      if (!res.ok) return;
      const data = await readJson(res);
      setMyActivity(Array.isArray(data) ? data : []);
    } catch {}
  }

  async function loadOrders(authToken) {
    try {
      const res = await fetch(API + "/orders", {
        headers: { Authorization: "Bearer " + authToken },
      });
      if (!res.ok) return;
      const data = await readJson(res);
      setOrders(Array.isArray(data) ? data : []);
    } catch {}
  }

  async function loadReceipts(authToken) {
    try {
      const res = await fetch(API + "/receipts", {
        headers: { Authorization: "Bearer " + authToken },
      });
      if (!res.ok) return;
      const data = await readJson(res);
      setReceipts(Array.isArray(data) ? data : []);
    } catch {}
  }

  
  async function loadAdminReport(authToken, roleOverride) {
    const activeRole = roleOverride || user?.role;
    if (activeRole !== "owner" && !hasOwnerControl) return;
    try {
      const res = await fetch(API + "/owner/admin-report", {
        headers: { Authorization: "Bearer " + authToken },
      });
      if (!res.ok) return;
      const data = await readJson(res);
      if (data && Array.isArray(data.rows)) {
        setAdminReportData(data);
      }
    } catch {}
  }

  async function loadStockReports(authToken, roleOverride) {
    const activeRole = roleOverride || user?.role;
    if (activeRole !== "owner" && !hasOwnerControl) {
      setStockReports([]);
      setShowStockReportPanel(false);
      return;
    }
    try {
      const res = await fetch(API + "/stock-reports", {
        headers: { Authorization: "Bearer " + authToken },
      });
      if (!res.ok) return;
      const data = await readJson(res);
      setStockReports(Array.isArray(data) ? data : []);
    } catch {}
  }

  async function loadUsers(authToken, roleOverride) {
    const activeRole = roleOverride || user?.role;
    if (!["owner", "admin"].includes(activeRole) && !hasOwnerControl) {
      setAllUsers([]);
      setShowUsersPanel(false);
      return;
    }
    try {
      const res = await fetch(API + "/users", {
        headers: { Authorization: "Bearer " + authToken },
      });
      if (!res.ok) return;
      const data = await readJson(res);
      setAllUsers(Array.isArray(data) ? data : []);
    } catch {}
  }

  async function loadAuditLogs(authToken, roleOverride) {
    const activeRole = roleOverride || user?.role;
    if (activeRole !== "owner" && !hasOwnerControl) {
      setAuditLogs([]);
      setShowAuditPanel(false);
      return;
    }
    try {
      const res = await fetch(API + "/audit-logs", {
        headers: { Authorization: "Bearer " + authToken },
      });
      if (!res.ok) return;
      const data = await readJson(res);
      setAuditLogs(Array.isArray(data) ? data : []);
    } catch {}
  }

  async function handleMarkNotificationRead(notifId) {
    if (!token) return;
    try {
      const res = await fetch(API + "/notifications/" + notifId + "/read", {
        method: "POST",
        headers: { Authorization: "Bearer " + token },
      });
      if (res.ok) await loadNotifications(token);
    } catch {}
  }

  async function handleMarkAllNotificationsRead() {
    if (!token) return;
    try {
      const res = await fetch(API + "/notifications/read-all", {
        method: "POST",
        headers: { Authorization: "Bearer " + token },
      });
      if (res.ok) {
        await loadNotifications(token);
        setNotice("All notifications marked as read.");
      }
    } catch {}
  }

  const unreadNotificationsCount = useMemo(
    () => notifications.filter((n) => !n.read).length,
    [notifications]
  );

  const adminAccounts = useMemo(() => {
    const q = userSearch.trim().toLowerCase();
    return allUsers.filter((u) => {
      const isAdm = ["owner", "admin", "pending_admin"].includes(u.role);
      const matchesText =
        !q ||
        (u.name || "").toLowerCase().includes(q) ||
        (u.email || "").toLowerCase().includes(q);
      return isAdm && matchesText;
    });
  }, [allUsers, userSearch]);

  const standardUserAccounts = useMemo(() => {
    const q = userSearch.trim().toLowerCase();
    return allUsers.filter((u) => {
      const isStd = u.role === "user";
      const matchesText =
        !q ||
        (u.name || "").toLowerCase().includes(q) ||
        (u.email || "").toLowerCase().includes(q);
      return isStd && matchesText;
    });
  }, [allUsers, userSearch]);

  const pendingAdmins = useMemo(
    () => allUsers.filter((u) => u.role === "pending_admin"),
    [allUsers]
  );

  const filteredAuditLogs = useMemo(() => {
    const q = logSearch.trim().toLowerCase();
    if (!q) return auditLogs;
    return auditLogs.filter(
      (log) =>
        (log.actorName || "").toLowerCase().includes(q) ||
        (log.actorRole || "").toLowerCase().includes(q) ||
        (log.action || "").toLowerCase().includes(q) ||
        (log.itemTitle || "").toLowerCase().includes(q) ||
        (log.details || "").toLowerCase().includes(q)
    );
  }, [auditLogs, logSearch]);

  const filteredMyActivity = useMemo(() => {
    const q = myActivitySearch.trim().toLowerCase();
    if (!q) return myActivity;
    return myActivity.filter(
      (act) =>
        (act.action || "").toLowerCase().includes(q) ||
        (act.title || "").toLowerCase().includes(q) ||
        (act.details || "").toLowerCase().includes(q)
    );
  }, [myActivity, myActivitySearch]);

  const filteredReceipts = useMemo(() => {
    const q = salesSearch.trim().toLowerCase();
    if (!q) return receipts;
    return receipts.filter(
      (r) =>
        (r.receiptNumber || "").toLowerCase().includes(q) ||
        (r.orderCode || "").toLowerCase().includes(q) ||
        (r.soldByName || "").toLowerCase().includes(q) ||
        (r.customerName || "").toLowerCase().includes(q) ||
        (r.customerEmail || "").toLowerCase().includes(q) ||
        (r.itemTitle || "").toLowerCase().includes(q)
    );
  }, [receipts, salesSearch]);

  const filteredStockReports = useMemo(() => {
    return stockReports.filter((r) => {
      if (stockReportFilter === "depleted") return r.alertType === "OUT_OF_STOCK";
      if (stockReportFilter === "low") return r.alertType === "LOW_STOCK";
      return true;
    });
  }, [stockReports, stockReportFilter]);

  const canManageInventory = useMemo(() => {
    if (!user || isCurrentUserRestricted) return false;
    return ["owner", "admin"].includes(user.role) || isActingOwner;
  }, [user, isCurrentUserRestricted, isActingOwner]);

  const canProcessOrdersAndSales = useMemo(() => {
    if (!user || isCurrentUserRestricted) return false;
    return ["owner", "admin"].includes(user.role) || isActingOwner;
  }, [user, isCurrentUserRestricted, isActingOwner]);

  function canRestrictTarget(targetUser) {
    if (!user || !targetUser || isCurrentUserRestricted) return false;
    if (targetUser.email === user.email || targetUser.role === "owner") return false;
    if (hasOwnerControl) return ["admin", "pending_admin", "user"].includes(targetUser.role);
    if (user.role === "admin") return ["pending_admin", "user"].includes(targetUser.role);
    return false;
  }

  function canBanDeleteTarget(targetUser) {
    if (!user || !hasOwnerControl) return false;
    if (targetUser.email === user.email || targetUser.role === "owner") return false;
    return ["admin", "pending_admin", "user"].includes(targetUser.role);
  }

  function getMaxAllowedOrderForItem(item) {
    const avail = Number(item.qty || 0);
    if (avail <= 0) return 0;
    const cap = Number(item.maxOrderPerUser || 0);
    if (!cap || cap <= 0) return avail;
    const alreadyOrdered = orders
      .filter((o) => o.itemId === item._id && o.status !== "rejected")
      .reduce((sum, o) => sum + Number(o.qty || 0), 0);
    return Math.min(avail, Math.max(0, cap - alreadyOrdered));
  }

  function handleAddToCart(item) {
    setError("");
    setNotice("");
    if (!token) return setError("Please sign in to add items to your cart.");
    if (isCurrentUserRestricted) {
      return setError(`Your account is restricted: ${user.restrictionReason || "No reason specified"}`);
    }

    const avail = Number(item.qty || 0);
    if (avail <= 0) {
      return setError(`This order is low — "${item.title}" is currently out of stock (restocking soon).`);
    }

    const maxAllowed = getMaxAllowedOrderForItem(item);
    if (maxAllowed <= 0) {
      return setError(`You have already reached the order limit for "${item.title}".`);
    }

    const rawQty = orderQtyMap[item._id] ?? "1";
    const addQty = Number(rawQty);

    if (Number.isNaN(addQty) || addQty <= 0 || !Number.isInteger(addQty)) {
      return setError("Enter a valid whole quantity (1 or more) to add to cart.");
    }

    const existingCartQty = Number(cart.find((c) => c.itemId === item._id)?.qty || 0);
    if (existingCartQty + addQty > maxAllowed) {
      return setError(
        `Only ${maxAllowed} unit(s) available for "${item.title}" — please enter ${maxAllowed} or less (or wait for restock).`
      );
    }

    setCart((prev) => {
      const existingIdx = prev.findIndex((c) => c.itemId === item._id);
      if (existingIdx >= 0) {
        const nextQty = Math.min(maxAllowed, Number(prev[existingIdx].qty || 0) + addQty);
        const updated = [...prev];
        updated[existingIdx] = {
          ...updated[existingIdx],
          qty: nextQty,
          unitPrice: Number(item.price || 0),
          maxAvailable: maxAllowed,
        };
        return updated;
      }
      return [
        ...prev,
        {
          itemId: item._id,
          itemTitle: item.title,
          itemCode: item.code,
          unitPrice: Number(item.price || 0),
          qty: addQty,
          maxAvailable: maxAllowed,
        },
      ];
    });

    setOrderQtyMap((prev) => ({ ...prev, [item._id]: "1" }));
    setNotice(`Added ${addQty} × "${item.title}" to Cart.`);
  }

  function handleUpdateCartQty(itemId, nextQtyRaw) {
    const nextQty = Number(nextQtyRaw);
    if (Number.isNaN(nextQty)) return;
    if (nextQty <= 0) {
      handleRemoveFromCart(itemId);
      return;
    }
    setCart((prev) =>
      prev.map((entry) => {
        if (entry.itemId !== itemId) return entry;
        const limit = Number(entry.maxAvailable || 9999);
        if (nextQty > limit) {
          setError(`Only ${limit} unit(s) left for "${entry.itemTitle}" — capped at ${limit}.`);
        }
        const clamped = Math.min(limit, Math.max(1, Math.floor(nextQty)));
        return { ...entry, qty: clamped };
      })
    );
  }

  function handleRemoveFromCart(itemId) {
    setCart((prev) => prev.filter((entry) => entry.itemId !== itemId));
  }

  function handleClearCart() {
    setCart([]);
    setNotice("Cart cleared.");
  }

  async function handleSubmitCartOrder() {
    setError("");
    setNotice("");
    if (!token) return setError("Please sign in first.");
    if (isCurrentUserRestricted) {
      return setError(`Your account is restricted: ${user.restrictionReason || "No reason specified"}`);
    }
    if (!cart.length) {
      return setError("Your cart is empty. Add items before placing a cart order.");
    }

    setSubmittingCart(true);
    try {
      const res = await fetch(API + "/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: "Bearer " + token },
        body: JSON.stringify({
          cartItems: cart.map((c) => ({ itemId: c.itemId, qty: Number(c.qty) })),
        }),
      });
      const data = await readJson(res);
      if (!res.ok) {
        await loadItems();
        throw new Error(data.message || "Failed to submit cart order");
      }

      setCart([]);
      setShowCartDrawer(false);
      setNotice(data.message);
      await refreshRoleData(token, user);
    } catch (e) {
      setError(e.message);
    } finally {
      setSubmittingCart(false);
    }
  }

  async function refreshRoleData(authToken, activeUser) {
    const role = activeUser?.role;
    await Promise.all([
      loadItems(),
      loadOrders(authToken),
      loadReceipts(authToken),
      loadNotifications(authToken),
      loadMyActivity(authToken),
    ]);

    if (["admin", "owner"].includes(role) || hasOwnerControl) {
      await loadUsers(authToken, role);
    } else {
      setAllUsers([]);
      setShowUsersPanel(false);
    }

    if (role === "owner" || hasOwnerControl) {
      await Promise.all([loadAuditLogs(authToken, "owner"), loadStockReports(authToken, "owner"), loadAdminReport(authToken, "owner")]);
    } else {
      setAuditLogs([]);
      setStockReports([]);
      setShowAuditPanel(false);
      setShowStockReportPanel(false);
    }
  }

  async function handleMakeUserAdmin(targetUserId, directPromote = true) {
    setError("");
    setNotice("");
    if (!hasOwnerControl) return setError("Only Owner can make a user an Admin.");
    try {
      const res = await fetch(API + "/users/" + targetUserId + "/invite-admin", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: "Bearer " + token },
        body: JSON.stringify({ directPromote }),
      });
      const data = await readJson(res);
      if (!res.ok) throw new Error(data.message || "Failed to update Admin role");
      setNotice(data.message);
      await refreshRoleData(token, user);
    } catch (e) {
      setError(e.message);
    }
  }

  async function handleDemoteAdmin(targetUser) {
    setError("");
    setNotice("");
    if (!hasOwnerControl) return setError("Only Owner can remove Admin privileges.");
    try {
      const res = await fetch(API + "/users/" + targetUser._id + "/demote-admin", {
        method: "POST",
        headers: { Authorization: "Bearer " + token },
      });
      const data = await readJson(res);
      if (!res.ok) throw new Error(data.message || "Failed to remove Admin role");
      setNotice(data.message);
      await refreshRoleData(token, user);
    } catch (e) {
      setError(e.message);
    }
  }

  async function handleToggleActingOwner(targetUser, allowFlag) {
    setError("");
    setNotice("");
    if (!hasOwnerControl) return setError("Only Owner can grant or revoke Acting Owner permission.");
    try {
      const res = await fetch(API + "/users/" + targetUser._id + "/delegate-owner", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: "Bearer " + token },
        body: JSON.stringify({ allow: allowFlag }),
      });
      const data = await readJson(res);
      if (!res.ok) throw new Error(data.message || "Failed to update Acting Owner permission");
      setNotice(data.message);
      await refreshRoleData(token, user);
    } catch (e) {
      setError(e.message);
    }
  }

  async function handleRespondAdminInvite(decision) {
    setError("");
    setNotice("");
    try {
      const res = await fetch(API + "/auth/respond-admin-invite", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: "Bearer " + token },
        body: JSON.stringify({ decision }),
      });
      const data = await readJson(res);
      if (!res.ok) throw new Error(data.message || "Failed to respond to Admin invitation");
      if (data.user) {
        setUser(data.user);
        localStorage.setItem("abian_store_user", JSON.stringify(data.user));
      }
      setNotice(data.message);
      await refreshRoleData(token, data.user || user);
    } catch (e) {
      setError(e.message);
    }
  }

  async function handleApproveOrder(orderId) {
    setError("");
    setNotice("");
    if (!canProcessOrdersAndSales) return setError("Only Approved Admin or Owner can approve orders.");
    try {
      const res = await fetch(API + "/orders/" + orderId + "/approve", {
        method: "POST",
        headers: { Authorization: "Bearer " + token },
      });
      const data = await readJson(res);
      if (!res.ok) throw new Error(data.message || "Failed to approve order");
      setNotice(data.message);
      await refreshRoleData(token, user);
    } catch (e) {
      setError(e.message);
    }
  }

  async function handleRejectOrder(orderId) {
    setError("");
    setNotice("");
    if (!canProcessOrdersAndSales) return setError("Only Approved Admin or Owner can decline orders.");
    try {
      const res = await fetch(API + "/orders/" + orderId + "/reject", {
        method: "POST",
        headers: { Authorization: "Bearer " + token },
      });
      const data = await readJson(res);
      if (!res.ok) throw new Error(data.message || "Failed to decline order");
      setNotice(data.message);
      await refreshRoleData(token, user);
    } catch (e) {
      setError(e.message);
    }
  }

  async function handleCompleteSale(orderId) {
    setError("");
    setNotice("");
    if (!canProcessOrdersAndSales) {
      return setError("Only Approved Admin or Owner can complete sales and issue bills.");
    }
    try {
      const res = await fetch(API + "/orders/" + orderId + "/sell", {
        method: "POST",
        headers: { Authorization: "Bearer " + token },
      });
      const data = await readJson(res);
      if (!res.ok) throw new Error(data.message || "Failed to complete sale");
      setNotice(data.message);
      await refreshRoleData(token, user);
    } catch (e) {
      setError(e.message);
    }
  }

  async function handleAcknowledgeStockReport(reportId) {
    setError("");
    setNotice("");
    if (!hasOwnerControl) return;
    try {
      const res = await fetch(API + "/stock-reports/" + reportId + "/acknowledge", {
        method: "POST",
        headers: { Authorization: "Bearer " + token },
      });
      const data = await readJson(res);
      if (!res.ok) throw new Error(data.message || "Failed to acknowledge report");
      setNotice(data.message);
      await refreshRoleData(token, user);
    } catch (e) {
      setError(e.message);
    }
  }

  function handleDownloadStockReportsCsv() {
    if (!filteredStockReports.length) {
      setError("No stock depletion/low-stock reports to export.");
      return;
    }
    const headers = [
      "No.",
      "Alert Type",
      "Product Title",
      "SKU Code",
      "Category",
      "Remaining Qty",
      "Triggered By",
      "Customer",
      "Receipt / Order",
      "Timestamp",
    ];
    const rows = filteredStockReports.map((r, idx) =>
      [
        idx + 1,
        `"${r.alertType}"`,
        `"${String(r.itemTitle || "").replace(/"/g, '""')}"`,
        `"${String(r.itemCode || "").replace(/"/g, '""')}"`,
        `"${String(r.category || "").replace(/"/g, '""')}"`,
        Number(r.remainingQty || 0),
        `"${String(r.triggeredByName || "System").replace(/"/g, '""')}"`,
        `"${String(r.customerName || "--").replace(/"/g, '""')}"`,
        `"${String(r.receiptNumber || r.orderCode || "--").replace(/"/g, '""')}"`,
        `"${formatDateTime(r.createdAt)}"`,
      ].join(",")
    );

    const csvContent = "\uFEFF" + [headers.join(","), ...rows].join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", `store-stock-reports-${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    setNotice(`Downloaded ${filteredStockReports.length} stock report row(s).`);
  }

  async function handleToggleRestrict(targetUser, restrictFlag) {
    setError("");
    setNotice("");
    const reason = (restrictReasonMap[targetUser._id] || "").trim();
    if (restrictFlag && !reason) {
      return setError(`Please enter a reason why "${targetUser.name}" is being restricted.`);
    }
    try {
      const res = await fetch(API + "/users/" + targetUser._id + "/restrict", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: "Bearer " + token },
        body: JSON.stringify({ restrict: restrictFlag, reason }),
      });
      const data = await readJson(res);
      if (!res.ok) throw new Error(data.message || "Failed to update restriction status");
      setRestrictReasonMap((prev) => ({ ...prev, [targetUser._id]: "" }));
      setNotice(data.message);
      await refreshRoleData(token, user);
    } catch (e) {
      setError(e.message);
    }
  }

  async function handleBanDeleteUser(targetUser) {
    setError("");
    setNotice("");
    const approved = Boolean(banApprovedMap[targetUser._id]);
    const reason = (banReasonMap[targetUser._id] || "").trim();
    if (!approved) {
      return setError(`Owner approval checkbox is required to ban and delete "${targetUser.name}".`);
    }
    if (!reason) {
      return setError(`Please enter a reason why "${targetUser.name}" is being banned and deleted.`);
    }
    try {
      const res = await fetch(API + "/users/" + targetUser._id, {
        method: "DELETE",
        headers: { "Content-Type": "application/json", Authorization: "Bearer " + token },
        body: JSON.stringify({ ownerApproved: true, reason }),
      });
      const data = await readJson(res);
      if (!res.ok) throw new Error(data.message || "Failed to ban and delete user");
      setBanReasonMap((prev) => ({ ...prev, [targetUser._id]: "" }));
      setBanApprovedMap((prev) => ({ ...prev, [targetUser._id]: false }));
      setNotice(data.message);
      await refreshRoleData(token, user);
      await fetchOwnerStatus();
    } catch (e) {
      setError(e.message);
    }
  }

  async function handleAuth(e) {
    e.preventDefault();
    setError("");
    setNotice("");
    setLoading(true);
    try {
      let route = "/auth/login";
      let body = { email: String(email || "").trim(), password: String(password || "") };

      if (authMode === "register") {
        route = "/auth/register";
        body = {
          name: name.trim() || String(email || "").split("@")[0],
          email: String(email || "").trim(),
          password: String(password || ""),
          requestAdmin,
        };
      } else if (authMode === "owner") {
        route = "/auth/owner-login";
        body = {
          name: name.trim() || "Store Owner",
          email: String(email || "").trim(),
          password: String(password || ""),
          ownerKey: String(ownerKey || "").trim(),
        };
      }

      const res = await fetch(API + route, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await readJson(res);
      if (!res.ok) throw new Error(data.message || "Authentication failed");

      localStorage.setItem("abian_store_token", data.token);
      localStorage.setItem("abian_store_user", JSON.stringify(data.user));
      setToken(data.token);
      setUser(data.user);

      if (data.ownerStatus) {
        setOwnerRegistered(Boolean(data.ownerStatus.ownerRegistered));
        setOwnerPresent(Boolean(data.ownerStatus.ownerPresent));
      } else {
        await fetchOwnerStatus();
      }
      setPassword("");
      setOwnerKey("");
      setNotice(
        data.message || `Signed in as ${data.user.name || data.user.email} (${data.user.role.toUpperCase()})`
      );
      await refreshRoleData(data.token, data.user);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleResetForgottenCredentials(e) {
    e.preventDefault();
    setError("");
    setNotice("");
    setLoading(true);
    try {
      const targetEmailInput = String(forgotCurrentEmail || email || "").trim();
      const res = await fetch(API + "/auth/reset-credentials", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          currentEmail: targetEmailInput,
          ownerKey: forgotOwnerKey,
          newEmail: forgotNewEmail,
          newPassword: forgotNewPassword,
        }),
      });
      const data = await readJson(res);
      if (!res.ok) throw new Error(data.message || "Failed to recover credentials");

      setEmail(data.email || targetEmailInput);
      setPassword(String(forgotNewPassword || "").trim());
      setForgotOwnerKey("");
      setForgotNewEmail("");
      setForgotNewPassword("");
      setShowForgotBox(false);
      setAuthMode("login");
      setNotice(data.message + " Ready to sign in.");
      await fetchOwnerStatus();
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleApproveAdmin(targetUserId, decision) {
    setError("");
    setNotice("");
    if (!hasOwnerControl) {
      return setError("Only Owner can approve or reject Admin requests.");
    }
    try {
      const res = await fetch(API + "/users/" + targetUserId + "/approve-admin", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: "Bearer " + token },
        body: JSON.stringify({ decision }),
      });
      const data = await readJson(res);
      if (!res.ok) throw new Error(data.message || "Approval action failed");
      setNotice(data.message);
      await refreshRoleData(token, user);
    } catch (e) {
      setError(e.message);
    }
  }

  function openProfileModal() {
    if (!user) return;
    setProfileName(user.name || "");
    setProfileEmail(user.email || "");
    setCurrentPassword("");
    setNewPassword("");
    setShowProfileModal((v) => !v);
  }

  async function handleUpdateProfile(e) {
    e.preventDefault();
    setError("");
    setNotice("");
    if (!token) return setError("Authentication required");
    setLoading(true);
    try {
      const res = await fetch(API + "/auth/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json", Authorization: "Bearer " + token },
        body: JSON.stringify({ name: profileName, newEmail: profileEmail, currentPassword, newPassword }),
      });
      const data = await readJson(res);
      if (!res.ok) throw new Error(data.message || "Profile update failed");
      localStorage.setItem("abian_store_token", data.token);
      localStorage.setItem("abian_store_user", JSON.stringify(data.user));
      setToken(data.token);
      setUser(data.user);
      setCurrentPassword("");
      setNewPassword("");
      setShowProfileModal(false);
      setNotice(data.message);
      await refreshRoleData(data.token, data.user);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleLogout() {
    try {
      if (token) {
        await fetch(API + "/auth/logout", {
          method: "POST",
          headers: { Authorization: "Bearer " + token },
        });
      }
    } catch {}
    localStorage.removeItem("abian_store_token");
    localStorage.removeItem("abian_store_user");
    setToken("");
    setUser(null);
    setCart([]);
    setShowCartDrawer(false);
    setAllUsers([]);
    setAuditLogs([]);
    setMyActivity([]);
    setNotifications([]);
    setOrders([]);
    setReceipts([]);
    setStockReports([]);
    setShowNotificationsPanel(false);
    setShowMyActivityPanel(false);
    setShowUsersPanel(false);
    setShowAuditPanel(false);
    setShowSalesReportPanel(false);
    setShowStockReportPanel(false);
    setShowAnalyticsPanel(false);
    setShowCsvModal(false);
    setShowProfileModal(false);
    await fetchOwnerStatus();
    setNotice("Signed out securely");
  }

  async function handleOrganizeCategories() {
    setError("");
    setNotice("");
    if (!canManageInventory) return setError("Only Approved Admin or Owner can organize categories.");
    setLoading(true);
    try {
      const res = await fetch(API + "/items/organize-categories", {
        method: "POST",
        headers: { Authorization: "Bearer " + token },
      });
      const data = await readJson(res);
      if (!res.ok) throw new Error(data.message || "Failed to organize categories");
      setViewMode("grouped");
      setSelectedCategory("All");
      setStockFilter("all");
      setNotice(data.message);
      await refreshRoleData(token, user);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleAddItem(e) {
    e.preventDefault();
    setError("");
    setNotice("");
    if (!canManageInventory) return setError("Only Approved Admin or Owner can add products.");
    if (category === "__OTHER__" && !customCategory.trim()) {
      return setError("Please enter a custom category name");
    }
    const cleanCat =
      category === "__OTHER__" ? normalizeCategory(customCategory) : normalizeCategory(category);

    setLoading(true);
    try {
      const res = await fetch(API + "/items", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: "Bearer " + token },
        body: JSON.stringify({
          title: title.trim(),
          code: code.trim() || "SKU-" + Date.now().toString().slice(-5),
          category: cleanCat,
          price: Number(price),
          qty: qty === "" ? 1 : Math.max(0, Number(qty) || 0),
          maxOrderPerUser: maxOrderPerUser === "" ? 0 : Math.max(0, Number(maxOrderPerUser) || 0),
        }),
      });
      const data = await readJson(res);
      if (!res.ok) throw new Error(data.message || "Failed to add item");
      setTitle("");
      setCode("");
      setPrice("");
      setQty("");
      setMaxOrderPerUser("");
      if (category === "__OTHER__") {
        setCategory(cleanCat);
        setCustomCategory("");
      }
      setRecentCleared(false);
      setSelectedCategory("All");
      setNotice(`Added "${data.title}" (${data.qty} units) to ${cleanCat}`);
      await refreshRoleData(token, user);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }

  function resolveBulkCategory(rawCat) {
    if (bulkDefaultCategory === "__OTHER__") {
      if (!bulkCustomCategory.trim()) {
        throw new Error("Please enter a custom category name for batch import");
      }
      return normalizeCategory(bulkCustomCategory);
    }
    if (bulkDefaultCategory !== "Auto") return normalizeCategory(bulkDefaultCategory);
    const cleaned = String(rawCat || "").trim();
    return cleaned ? normalizeCategory(cleaned) : "General";
  }

  function parseRows(raw) {
    const clean = raw.trim();
    if (!clean) return [];
    if (clean[0] === "[" || clean[0] === "{") {
      const parsed = JSON.parse(clean);
      const list = Array.isArray(parsed) ? parsed : Array.isArray(parsed.items) ? parsed.items : [parsed];
      return list.map((x, idx) => ({
        title: String(x.title || x.name || "").trim() || "Item " + (idx + 1),
        code: String(x.code || x.sku || "").trim() || "SKU-" + (idx + 1),
        price: Number(x.price) || 0,
        qty: Number(x.qty !== undefined ? x.qty : x.stock !== undefined ? x.stock : 1) || 1,
        maxOrderPerUser: Number(x.maxOrderPerUser) || 0,
        category: resolveBulkCategory(x.category),
      }));
    }
    return clean
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean)
      .map((line, idx) => {
        const p = line.split(",").map((s) => s.trim());
        if (p.length < 3) throw new Error(`Row ${idx + 1}: Format must be Title, Code, Price, Qty, Category`);
        return {
          title: p[0],
          code: p[1] || "SKU-" + (idx + 1),
          price: Number(p[2]) || 0,
          qty: Number(p[3]) || 1,
          maxOrderPerUser: 0,
          category: resolveBulkCategory(p[4]),
        };
      });
  }

  async function handleBulkAdd(e) {
    e.preventDefault();
    setError("");
    setNotice("");
    if (!canManageInventory) return setError("Only Approved Admin or Owner can import items.");
    let parsed;
    try {
      parsed = parseRows(bulkText);
      if (!parsed.length) return setError("Enter at least one item row to import");
    } catch (e) {
      return setError(e.message);
    }
    setLoading(true);
    try {
      const res = await fetch(API + "/items/bulk", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: "Bearer " + token },
        body: JSON.stringify({ items: parsed }),
      });
      const data = await readJson(res);
      if (!res.ok) throw new Error(data.message || "Batch import failed");
      setBulkText("");
      if (bulkDefaultCategory === "__OTHER__") {
        setBulkDefaultCategory("Auto");
        setBulkCustomCategory("");
      }
      setRecentCleared(false);
      setSelectedCategory("All");
      setNotice(`Imported ${data.count} records`);
      await refreshRoleData(token, user);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }

  function startEdit(item) {
    if (!canManageInventory) return setError("Only Approved Admin or Owner can edit or reduce products.");
    const normalized = normalizeCategory(item.category);
    setEditingId(item._id);
    setEditForm({
      title: item.title,
      code: item.code,
      category: normalized,
      customCategory: "",
      price: String(item.price),
      qty: String(item.qty),
      maxOrderPerUser: String(item.maxOrderPerUser ?? 0),
    });
  }

  async function saveEdit(id) {
    setError("");
    setNotice("");
    if (!canManageInventory) return setError("Insufficient permissions to save edit.");
    if (editForm.category === "__OTHER__" && !editForm.customCategory.trim()) {
      return setError("Please enter a custom category name");
    }
    const cleanCat =
      editForm.category === "__OTHER__"
        ? normalizeCategory(editForm.customCategory)
        : normalizeCategory(editForm.category);

    try {
      const res = await fetch(API + "/items/" + id, {
        method: "PATCH",
        headers: { "Content-Type": "application/json", Authorization: "Bearer " + token },
        body: JSON.stringify({
          title: editForm.title.trim(),
          code: editForm.code.trim(),
          category: cleanCat,
          price: Number(editForm.price),
          qty: Number(editForm.qty),
          maxOrderPerUser: Math.max(0, Number(editForm.maxOrderPerUser) || 0),
        }),
      });
      const data = await readJson(res);
      if (!res.ok) throw new Error(data.message || "Update failed");
      setEditingId(null);
      setNotice(`Updated "${data.title}" (${cleanCat})`);
      await refreshRoleData(token, user);
    } catch (e) {
      setError(e.message);
    }
  }

  async function handleQuickReduceQty(item, delta = 1) {
    setError("");
    setNotice("");
    if (!canManageInventory) return setError("Only Approved Admin or Owner can reduce stock.");
    const currentQty = Number(item.qty || 0);
    if (currentQty <= 0) return setError(`"${item.title}" already has 0 stock.`);
    const nextQty = Math.max(0, currentQty - delta);
    try {
      const res = await fetch(API + "/items/" + item._id, {
        method: "PATCH",
        headers: { "Content-Type": "application/json", Authorization: "Bearer " + token },
        body: JSON.stringify({ qty: nextQty }),
      });
      const data = await readJson(res);
      if (!res.ok) throw new Error(data.message || "Failed to reduce stock");
      setNotice(`Reduced "${item.title}" stock from ${currentQty} to ${nextQty}`);
      await refreshRoleData(token, user);
    } catch (e) {
      setError(e.message);
    }
  }

  async function handleDelAll(item) {
    setError("");
    setNotice("");
    if (!canManageInventory) return setError("Only Approved Admin or Owner can delete products.");
    try {
      const res = await fetch(API + "/items/" + item._id, {
        method: "DELETE",
        headers: { Authorization: "Bearer " + token },
      });
      const data = await readJson(res);
      if (!res.ok) throw new Error(data.message || "Delete failed");
      setNotice(`Deleted "${item.title}"`);
      await refreshRoleData(token, user);
    } catch (e) {
      setError(e.message);
    }
  }

  const allCategoryNames = useMemo(() => {
    const extra = items
      .map((i) => normalizeCategory(i.category))
      .filter((c) => !BASE_CATEGORIES.includes(c));
    return [...BASE_CATEGORIES, ...Array.from(new Set(extra))];
  }, [items]);

  const categoryCounts = useMemo(() => {
    const map = { All: items.length };
    for (const c of allCategoryNames) map[c] = 0;
    for (const item of items) {
      const cat = normalizeCategory(item.category);
      map[cat] = (map[cat] || 0) + 1;
    }
    return map;
  }, [items, allCategoryNames]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = items.filter((i) => {
      const itemCat = normalizeCategory(i.category);
      const matchesCat = selectedCategory === "All" || itemCat === selectedCategory;
      const matchesText =
        !q ||
        (i.title || "").toLowerCase().includes(q) ||
        (i.code || "").toLowerCase().includes(q) ||
        itemCat.toLowerCase().includes(q);
      const itemQty = Number(i.qty || 0);
      if (stockFilter === "low") return matchesCat && matchesText && itemQty > 0 && itemQty <= 4;
      if (stockFilter === "high") return matchesCat && matchesText && itemQty > 4;
      if (stockFilter === "out") return matchesCat && matchesText && itemQty <= 0;
      return matchesCat && matchesText;
    });

    if (sortBy === "price-desc") return [...list].sort((a, b) => Number(b.price || 0) - Number(a.price || 0));
    if (sortBy === "price-asc") return [...list].sort((a, b) => Number(a.price || 0) - Number(b.price || 0));
    if (sortBy === "qty-asc") return [...list].sort((a, b) => Number(a.qty || 0) - Number(b.qty || 0));
    return list;
  }, [items, search, stockFilter, selectedCategory, sortBy]);

  function handleActivateLowStockOnly() {
    setStockFilter((prev) => {
      const next = prev === "low" ? "all" : "low";
      setNotice(
        next === "low"
          ? "Showing Low Stock items only (1–4 units)."
          : "Showing all stock levels."
      );
      return next;
    });
    const invEl = document.getElementById("inventory-section");
    if (invEl) invEl.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  const customCsvSelection = useMemo(() => {
    const rows = items.filter((i) => {
      const itemCat = normalizeCategory(i.category);
      const matchesCat = csvCategory === "All" || itemCat === csvCategory;
      const q = search.trim().toLowerCase();
      const matchesText =
        !q ||
        (i.title || "").toLowerCase().includes(q) ||
        (i.code || "").toLowerCase().includes(q) ||
        itemCat.toLowerCase().includes(q);
      const qtyVal = Number(i.qty || 0);
      if (csvStockFilter === "low") return matchesCat && matchesText && qtyVal > 0 && qtyVal <= 4;
      if (csvStockFilter === "high") return matchesCat && matchesText && qtyVal > 4;
      if (csvStockFilter === "out") return matchesCat && matchesText && qtyVal <= 0;
      return matchesCat && matchesText;
    });

    if (csvSortBy === "title") return [...rows].sort((a, b) => String(a.title || "").localeCompare(String(b.title || "")));
    if (csvSortBy === "price-desc") return [...rows].sort((a, b) => Number(b.price || 0) - Number(a.price || 0));
    if (csvSortBy === "qty-asc") return [...rows].sort((a, b) => Number(a.qty || 0) - Number(b.qty || 0));
    return [...rows].sort((a, b) => {
      const catCmp = normalizeCategory(a.category).localeCompare(normalizeCategory(b.category));
      return catCmp !== 0 ? catCmp : String(a.title || "").localeCompare(String(b.title || ""));
    });
  }, [items, csvCategory, csvStockFilter, csvSortBy, search]);

  function openCsvControls() {
    setCsvCategory(selectedCategory);
    setCsvStockFilter(stockFilter);
    setShowCsvModal(true);
  }

  function handleConfirmDownloadCsv(e) {
    e.preventDefault();
    setError("");
    if (!customCsvSelection.length) return setError("No items match your selected CSV filters.");

    const headers = ["No.", "Category", "Product Title", "SKU Code", "Unit Price ($)", "Stock Qty", "Subtotal ($)"];
    const csvRows = customCsvSelection.map((i, idx) => {
      const priceVal = Number(i.price || 0);
      const qtyVal = Number(i.qty || 0);
      return [
        idx + 1,
        `"${normalizeCategory(i.category).replace(/"/g, '""')}"`,
        `"${String(i.title || "").replace(/"/g, '""')}"`,
        `"${String(i.code || "").replace(/"/g, '""')}"`,
        priceVal.toFixed(2),
        qtyVal,
        (priceVal * qtyVal).toFixed(2),
      ].join(",");
    });

    const csvContent = "\uFEFF" + [headers.join(","), ...csvRows].join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", `store-inventory-${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    setShowCsvModal(false);
    setNotice(`Downloaded custom CSV (${customCsvSelection.length} items)`);
  }

  const groupedByCategory = useMemo(() => {
    const groups = {};
    for (const item of filtered) {
      const cat = normalizeCategory(item.category);
      if (!groups[cat]) groups[cat] = [];
      groups[cat].push(item);
    }
    return Object.entries(groups).sort(([a], [b]) => a.localeCompare(b));
  }, [filtered]);

  const stats = useMemo(() => {
    const lowStockCount = items.filter((i) => Number(i.qty || 0) > 0 && Number(i.qty || 0) <= 4).length;
    const depletedCount = items.filter((i) => Number(i.qty || 0) <= 0).length;
    const activeCategories = new Set(items.map((i) => normalizeCategory(i.category))).size;
    return {
      count: items.length,
      qty: items.reduce((s, i) => s + Number(i.qty || 0), 0),
      value: items.reduce((s, i) => s + Number(i.price || 0) * Number(i.qty || 0), 0),
      lowStock: lowStockCount,
      depleted: depletedCount,
      categories: activeCategories,
    };
  }, [items]);

  const categoryAnalytics = useMemo(() => {
    return allCategoryNames
      .map((cat, idx) => {
        const catItems = items.filter((i) => normalizeCategory(i.category) === cat);
        const itemCount = catItems.length;
        const unitCount = catItems.reduce((s, i) => s + Number(i.qty || 0), 0);
        const totalValue = catItems.reduce((s, i) => s + Number(i.price || 0) * Number(i.qty || 0), 0);
        return {
          category: cat,
          itemCount,
          unitCount,
          totalValue,
          itemPct: stats.count > 0 ? (itemCount / stats.count) * 100 : 0,
          unitPct: stats.qty > 0 ? (unitCount / stats.qty) * 100 : 0,
          valuePct: stats.value > 0 ? (totalValue / stats.value) * 100 : 0,
          gradient: GRAPH_COLORS[idx % GRAPH_COLORS.length],
        };
      })
      .sort((a, b) => b.itemCount - a.itemCount);
  }, [allCategoryNames, items, stats]);

  const recentlyAddedStock = useMemo(() => {
    if (recentCleared) return [];
    return [...items].sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
  }, [items, recentCleared]);

  function renderItemActionControls(item) {
    const availQty = Number(item.qty || 0);
    const isOut = availQty <= 0;
    const maxAllowed = getMaxAllowedOrderForItem(item);
    const perUserCap = Number(item.maxOrderPerUser || 0);

    return (
      <div className="flex flex-wrap items-center gap-2">
        {isOut ? (
          <span className="text-[11px] font-bold px-2.5 py-1 rounded bg-rose-500/20 text-rose-300 border border-rose-500/40">
            This order is low — restocking soon
          </span>
        ) : (
          !canManageInventory && (
            <span className="text-[11px] font-semibold px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
              In Stock
            </span>
          )
        )}

        {!canManageInventory && perUserCap > 0 && !isOut && (
          <span className="text-[11px] font-semibold px-2 py-0.5 rounded bg-purple-500/15 text-purple-300 border border-purple-500/30">
            Limit: {perUserCap}/user
          </span>
        )}

        {!canManageInventory && (
          <div className="flex items-center rounded-lg bg-slate-900 border border-indigo-500/40 overflow-hidden">
            <input
              type="number"
              min="1"
              disabled={isOut || maxAllowed <= 0}
              value={orderQtyMap[item._id] ?? "1"}
              onChange={(e) => setOrderQtyMap((prev) => ({ ...prev, [item._id]: e.target.value }))}
              aria-label="Cart quantity"
              className="w-12 px-1.5 py-1 text-xs font-mono text-center bg-transparent text-white disabled:opacity-40 outline-none"
            />
            <button
              type="button"
              disabled={isOut || maxAllowed <= 0 || isCurrentUserRestricted}
              onClick={() => handleAddToCart(item)}
              className="px-3 py-1 text-xs font-semibold bg-indigo-600 hover:bg-indigo-500 disabled:opacity-35 disabled:cursor-not-allowed text-white border-l border-indigo-500/30 transition cursor-pointer"
            >
              {isOut ? "Order Low" : maxAllowed <= 0 ? "Limit Reached" : "Add to Cart"}
            </button>
          </div>
        )}

        {canManageInventory && (
          <>
            <button
              type="button"
              disabled={availQty <= 0}
              onClick={() => handleQuickReduceQty(item, 1)}
              className="px-2.5 py-1 rounded-md text-xs font-semibold bg-amber-600/20 hover:bg-amber-600 disabled:opacity-35 text-amber-200 hover:text-white border border-amber-500/30 transition cursor-pointer"
            >
              -1 Stock
            </button>
            <button
              type="button"
              onClick={() => startEdit(item)}
              className="px-2.5 py-1 rounded-md text-xs font-medium bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 transition cursor-pointer"
            >
              Edit
            </button>
            <button
              type="button"
              onClick={() => handleDelAll(item)}
              className="px-2.5 py-1 rounded-md text-xs font-semibold bg-rose-600/20 hover:bg-rose-600 text-rose-300 hover:text-white border border-rose-500/30 transition cursor-pointer"
            >
              Delete
            </button>
          </>
        )}
      </div>
    );
  }

  function renderEditRow(item) {
    return (
      <div className="space-y-2.5">
        <div className="grid grid-cols-1 sm:grid-cols-7 gap-2 items-center">
          <input
            type="text"
            value={editForm.title}
            onChange={(e) => setEditForm({ ...editForm, title: e.target.value })}
            className="px-3 py-2 rounded-lg text-sm bg-slate-900 border border-slate-700 text-white"
          />
          <input
            type="text"
            value={editForm.code}
            onChange={(e) => setEditForm({ ...editForm, code: e.target.value })}
            className="px-3 py-2 rounded-lg text-sm font-mono bg-slate-900 border border-slate-700 text-white"
          />
          <select
            value={editForm.category}
            onChange={(e) => setEditForm({ ...editForm, category: e.target.value })}
            className="px-3 py-2 rounded-lg text-sm bg-slate-900 border border-slate-700 text-white"
          >
            {allCategoryNames.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
            <option value="__OTHER__">+ Others (Custom)</option>
          </select>
          <input
            type="number"
            step="any"
            min="0"
            value={editForm.price}
            onChange={(e) => setEditForm({ ...editForm, price: e.target.value })}
            className="px-3 py-2 rounded-lg text-sm bg-slate-900 border border-slate-700 text-white"
          />
          <input
            type="number"
            min="0"
            value={editForm.qty}
            onChange={(e) => setEditForm({ ...editForm, qty: e.target.value })}
            className="px-3 py-2 rounded-lg text-sm bg-slate-900 border border-slate-700 text-white"
          />
          <input
            type="number"
            min="0"
            value={editForm.maxOrderPerUser}
            onChange={(e) => setEditForm({ ...editForm, maxOrderPerUser: e.target.value })}
            className="px-3 py-2 rounded-lg text-sm bg-slate-900 border border-slate-700 text-white"
          />
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => saveEdit(item._id)}
              className="flex-1 py-2 rounded-lg text-xs font-semibold bg-emerald-600 hover:bg-emerald-500 text-white cursor-pointer"
            >
              Save
            </button>
            <button
              type="button"
              onClick={() => setEditingId(null)}
              className="px-2.5 py-2 rounded-lg text-xs bg-slate-800 border border-slate-700 text-slate-300 cursor-pointer"
            >
              Cancel
            </button>
          </div>
        </div>
      </div>
    );
  }

  function renderGroupedCard(item) {
    const isEditing = editingId === item._id;
    const itemQty = Number(item.qty || 0);
    const lineTotal = Number(item.price || 0) * itemQty;
    const itemCat = normalizeCategory(item.category);

    return (
      <div
        key={item._id}
        className="p-3.5 rounded-xl bg-slate-950/90 border border-slate-800 hover:border-indigo-500/40 transition"
      >
        {isEditing ? (
          renderEditRow(item)
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="space-y-1.5 min-w-[220px]">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-bold text-sm sm:text-base text-white tracking-tight">{item.title}</span>
                <span className="text-xs font-mono px-2 py-0.5 rounded bg-slate-900 text-indigo-300 border border-slate-800">
                  {item.code}
                </span>
                <span className="text-[11px] font-medium px-2 py-0.5 rounded bg-purple-500/15 text-purple-300 border border-purple-500/30">
                  {itemCat}
                </span>
              </div>
              <div className="text-xs text-slate-400 flex flex-wrap items-center gap-3">
                <span>
                  Price: <strong className="text-emerald-400 font-mono">${Number(item.price || 0).toFixed(2)}</strong>
                </span>
                {canManageInventory && (
                  <>
                    <span>•</span>
                    <span>
                      Stock: <strong className="text-indigo-300 font-mono">{itemQty}</strong>
                    </span>
                    <span>•</span>
                    <span>
                      Subtotal: <strong className="text-slate-200 font-mono">${lineTotal.toFixed(2)}</strong>
                    </span>
                  </>
                )}
              </div>
              {canManageInventory && (
                <div className="text-[11px] text-slate-500">
                  By: <strong className="text-slate-300">{item.createdByName || "System"}</strong> • Added:{" "}
                  {formatDateTime(item.createdAt)}
                </div>
              )}
            </div>
            {renderItemActionControls(item)}
          </div>
        )}
      </div>
    );
  }

  function renderBillReceiptCard(rec) {
    const hasLines = Array.isArray(rec.items) && rec.items.length > 0;
    const total = Number(rec.totalAmount || 0);

    return (
      <div
        key={rec._id}
        className="p-4 rounded-xl bg-slate-950 border border-emerald-500/30 space-y-2.5 text-xs"
      >
        <div className="flex items-center justify-between border-b border-slate-800 pb-2">
          <div>
            <span className="font-mono font-bold text-emerald-300 text-sm">
              BILL #{rec.receiptNumber}{" "}
              <span className="text-[10px] text-indigo-300">({rec.orderCode})</span>
            </span>
            <div className="text-[10px] text-slate-400">
              Paid &amp; Issued: <strong className="text-slate-200">{formatDateTime(rec.soldAt)}</strong>
            </div>
          </div>
          <div className="text-right">
            <div className="text-[10px] uppercase tracking-wider text-slate-400">Total Paid</div>
            <div className="text-base font-extrabold font-mono text-emerald-400">${total.toFixed(2)}</div>
          </div>
        </div>

        {hasLines ? (
          <div className="space-y-1.5">
            {rec.items.map((line, idx) => {
              const lQty = Number(line.qty || 1);
              const lUnit = Number(line.unitPrice || 0);
              const lTot = Number(line.lineTotal ?? lQty * lUnit);
              return (
                <div
                  key={`${rec._id}-${idx}`}
                  className="bg-slate-900/90 p-2 rounded-lg border border-slate-800 flex items-center justify-between gap-2 text-[11px]"
                >
                  <div>
                    <span className="font-bold text-white">{line.itemTitle}</span>{" "}
                    <span className="text-slate-400 font-mono">({line.itemCode})</span>
                    <div className="text-slate-400 font-mono">
                      ${lUnit.toFixed(2)} × {lQty}
                    </div>
                  </div>
                  <div className="font-mono font-bold text-emerald-300">${lTot.toFixed(2)}</div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="bg-slate-900/90 p-2.5 rounded-lg border border-slate-800 space-y-1">
            <div className="flex items-center justify-between font-bold text-white">
              <span>
                {rec.itemTitle} <span className="text-slate-400 font-mono text-[11px]">({rec.itemCode})</span>
              </span>
              <span className="text-indigo-300 font-mono">Qty: {Number(rec.qty || 1)}</span>
            </div>
            <div className="flex items-center justify-between text-[11px] text-slate-400">
              <span className="font-mono">Unit Price: ${Number(rec.unitPrice || 0).toFixed(2)}</span>
              <span className="font-mono">
                Total: <strong className="text-emerald-300">${total.toFixed(2)}</strong>
              </span>
            </div>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400 pt-1">
          <span>
            Buyer: <strong className="text-slate-200">{rec.customerName}</strong> ({rec.customerEmail})
          </span>
          <span>
            Sold By: <strong className="text-amber-300">{rec.soldByName}</strong> (
            {String(rec.soldByRole || "admin").toUpperCase()})
          </span>
        </div>
      </div>
    );
  }

  const unacknowledgedAlertsCount = stockReports.filter((r) => !r.acknowledged).length;

  return (
    <div className="min-h-screen w-full bg-[#060913] text-slate-100 flex flex-col justify-between selection:bg-indigo-500/30">
      {(error || notice) && (
        <div className="fixed top-4 right-4 z-50 flex flex-col gap-2.5 max-w-md w-[calc(100vw-2rem)] pointer-events-none">
          {error && (
            <div
              role="alert"
              className="pointer-events-auto flex items-start justify-between gap-3 px-4 py-3 rounded-xl bg-rose-950/95 border border-rose-500/70 text-rose-100 shadow-2xl backdrop-blur-md text-xs sm:text-sm"
            >
              <div className="flex items-start gap-2.5">
                <span className="mt-1.5 w-2 h-2 rounded-full bg-rose-400 shrink-0" />
                <span className="font-medium leading-snug">{error}</span>
              </div>
              <button
                type="button"
                onClick={() => setError("")}
                className="text-[11px] font-semibold text-rose-300 hover:text-white shrink-0 cursor-pointer"
              >
                Close
              </button>
            </div>
          )}
          {notice && (
            <div
              role="status"
              className="pointer-events-auto flex items-start justify-between gap-3 px-4 py-3 rounded-xl bg-emerald-950/95 border border-emerald-500/70 text-emerald-100 shadow-2xl backdrop-blur-md text-xs sm:text-sm"
            >
              <div className="flex items-start gap-2.5">
                <span className="mt-1.5 w-2 h-2 rounded-full bg-emerald-400 shrink-0" />
                <span className="font-medium leading-snug">{notice}</span>
              </div>
              <button
                type="button"
                onClick={() => setNotice("")}
                className="text-[11px] font-semibold text-emerald-300 hover:text-white shrink-0 cursor-pointer"
              >
                Close
              </button>
            </div>
          )}
        </div>
      )}

      <main className="relative z-10 w-full px-4 sm:px-8 lg:px-12 py-6 space-y-5 flex-1 flex flex-col">
        {user && isActingOwner && (
          <div className="w-full p-3.5 rounded-xl bg-fuchsia-950/75 border border-fuchsia-400/50 text-fuchsia-100 text-xs sm:text-sm flex items-center justify-between">
            <span>
              <strong>Acting Owner Mode Active:</strong> Owner is currently offline, so you have full Owner controls granted to you.
            </span>
            <span className="font-mono text-[11px] px-2.5 py-0.5 rounded bg-fuchsia-500/20 border border-fuchsia-400/40">
              ACTING OWNER
            </span>
          </div>
        )}

        {user && user.adminInviteStatus === "invited" && user.role !== "admin" && user.role !== "owner" && (
          <div className="w-full p-4 rounded-xl bg-amber-950/85 border border-amber-400/50 text-amber-100 flex flex-wrap items-center justify-between gap-3">
            <div className="text-xs sm:text-sm">
              <strong className="text-amber-300">Admin Role Invitation:</strong>{" "}
              {user.adminInvitedBy || "Store Owner"} invited you to become an <strong>Admin</strong>.
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => handleRespondAdminInvite("accept")}
                className="px-4 py-1.5 rounded-lg text-xs font-bold bg-emerald-600 hover:bg-emerald-500 text-white cursor-pointer"
              >
                Accept Admin Role
              </button>
              <button
                type="button"
                onClick={() => handleRespondAdminInvite("decline")}
                className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-800 hover:bg-rose-600 text-slate-200 cursor-pointer"
              >
                Decline
              </button>
            </div>
          </div>
        )}

        {user && (
          <header className="w-full rounded-2xl bg-slate-900/90 border border-slate-800 p-5 sm:p-6 space-y-4 shadow-xl">
            <div className="flex flex-col xl:flex-row xl:items-center xl:justify-between gap-4">
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  {isOwner && (
                    <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-300 border border-emerald-500/25 flex items-center gap-1.5">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping" />
                      Live • Owner Online
                    </span>
                  )}

                  {hasOwnerControl && unacknowledgedAlertsCount > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        loadStockReports(token, "owner");
                        setShowStockReportPanel(true);
                      }}
                      className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-rose-500/20 text-rose-200 border border-rose-500/40 hover:bg-rose-500/30 cursor-pointer"
                    >
                      Stock Alert ({unacknowledgedAlertsCount})
                    </button>
                  )}

                  {isPendingAdmin && (
                    <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-orange-500/20 text-orange-200 border border-orange-500/40">
                      Pending Admin — Locked
                    </span>
                  )}

                  {isApprovedAdmin && !isActingOwner && (
                    <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/35">
                      Approved Admin
                    </span>
                  )}

                  {hasOwnerControl && pendingAdmins.length > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        loadUsers(token, "owner");
                        setShowUsersPanel(true);
                      }}
                      className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-rose-500/20 text-rose-200 border border-rose-500/40 hover:bg-rose-500/30 cursor-pointer"
                    >
                      Admin Requests ({pendingAdmins.length})
                    </button>
                  )}
                </div>

                <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
                  {isOwner || isActingOwner
                    ? "Store Command"
                    : isApprovedAdmin
                    ? "Store Admin Workspace"
                    : isPendingAdmin
                    ? "Store Pending Portal"
                    : "Store Order Portal"}
                </h1>
              </div>

              <div className="flex flex-wrap items-center gap-2 rounded-xl bg-slate-950 border border-slate-800 p-3">
                <div className="flex items-center gap-2.5 pr-2">
                  <div className="w-9 h-9 rounded-lg bg-indigo-600 flex items-center justify-center font-extrabold text-sm text-white uppercase shrink-0">
                    {(user.name || user.email || "U")[0]}
                  </div>
                  <div className="leading-tight">
                    <div className="font-bold text-xs sm:text-sm text-white flex items-center gap-1.5">
                      <span>{user.name || user.email.split("@")[0]}</span>
                      <span
                        className={`px-1.5 py-0.5 rounded font-bold uppercase text-[10px] border ${roleBadgeClass(
                          user.role
                        )}`}
                      >
                        {isActingOwner ? "Acting Owner" : user.role === "pending_admin" ? "Pending" : user.role}
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-400">{user.email}</div>
                  </div>
                </div>

                {!canManageInventory && (
                  <button
                    type="button"
                    onClick={() => setShowCartDrawer((v) => !v)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition cursor-pointer flex items-center gap-2 ${
                      cart.length > 0
                        ? "bg-emerald-600/25 hover:bg-emerald-600 text-emerald-200 hover:text-white border-emerald-400/50"
                        : "bg-slate-800 hover:bg-slate-700 text-slate-200 border-slate-700"
                    }`}
                  >
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      className="w-4 h-4 shrink-0"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                      strokeWidth={2}
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z"
                      />
                    </svg>
                    <span>Cart</span>
                    <span className="px-1.5 py-0.5 rounded text-[10px] font-mono bg-indigo-600 text-white font-extrabold">
                      {cart.length}
                    </span>
                    {cart.length > 0 && (
                      <span className="font-mono text-[11px] text-emerald-300">
                        ${cartTotalAmount.toFixed(2)}
                      </span>
                    )}
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => {
                    loadNotifications(token);
                    setShowNotificationsPanel((v) => !v);
                  }}
                  className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-indigo-600/20 hover:bg-indigo-600 text-indigo-200 hover:text-white border border-indigo-500/40 transition cursor-pointer flex items-center gap-1.5"
                >
                  <span>Alerts</span>
                  <span
                    className={`px-1.5 py-0.2 rounded text-[10px] font-mono font-bold ${
                      unreadNotificationsCount > 0 ? "bg-rose-500 text-white" : "bg-slate-800 text-slate-300"
                    }`}
                  >
                    {unreadNotificationsCount}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    loadMyActivity(token);
                    setShowMyActivityPanel((v) => !v);
                  }}
                  className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-sky-600/15 hover:bg-sky-600 text-sky-300 hover:text-white border border-sky-500/30 transition cursor-pointer"
                >
                  {showMyActivityPanel ? "Hide Activity" : `Activity (${myActivity.length})`}
                </button>

                {hasOwnerControl && (
                  <button
                    type="button"
                    onClick={() => {
                      loadStockReports(token, "owner");
                      setShowStockReportPanel((v) => !v);
                    }}
                    className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-rose-600/15 hover:bg-rose-600 text-rose-300 hover:text-white border border-rose-500/30 transition cursor-pointer"
                  >
                    {showStockReportPanel ? "Hide Stock Rep." : `Stock Rep. (${stockReports.length})`}
                  </button>
                )}

                {canManageInventory && (
                  <button
                    type="button"
                    onClick={() => setShowAnalyticsPanel((v) => !v)}
                    className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-indigo-600/15 hover:bg-indigo-600 text-indigo-300 hover:text-white border border-indigo-500/30 transition cursor-pointer"
                  >
                    {showAnalyticsPanel ? "Hide %" : "Analytics %"}
                  </button>
                )}

                {hasOwnerControl && (
                  <button
                    type="button"
                    onClick={() => {
                      loadReceipts(token);
                      setShowSalesReportPanel((v) => !v);
                    }}
                    className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-cyan-600/15 hover:bg-cyan-600 text-cyan-300 hover:text-white border border-cyan-500/30 transition cursor-pointer"
                  >
                    {showSalesReportPanel ? "Hide Sales" : `Sales (${receipts.length})`}
                  </button>
                )}

                {canManageInventory && (
                  <button
                    type="button"
                    onClick={openCsvControls}
                    className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-emerald-600/15 hover:bg-emerald-600 text-emerald-300 hover:text-white border border-emerald-500/30 transition cursor-pointer"
                  >
                    CSV ({items.length})
                  </button>
                )}

                {hasOwnerControl && (
                  <button
                    type="button"
                    onClick={() => {
                      loadAuditLogs(token, "owner");
                      setShowAuditPanel((v) => !v);
                    }}
                    className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-amber-600/15 hover:bg-amber-600 text-amber-300 hover:text-white border border-amber-500/30 transition cursor-pointer"
                  >
                    {showAuditPanel ? "Hide Logs" : `Logs (${auditLogs.length})`}
                  </button>
                )}

                <button
                  type="button"
                  onClick={openProfileModal}
                  className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-purple-600/15 hover:bg-purple-600 text-purple-300 hover:text-white border border-purple-500/30 transition cursor-pointer"
                >
                  Account
                </button>

                {(isApprovedAdmin || hasOwnerControl) && (
                  <button
                    type="button"
                    onClick={() => {
                      loadUsers(token, user.role);
                      setShowUsersPanel((v) => !v);
                    }}
                    className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition cursor-pointer"
                  >
                    {showUsersPanel ? "Hide Users" : `Users (${allUsers.length})`}
                  </button>
                )}

                <button
                  onClick={handleLogout}
                  className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-800 hover:bg-rose-600 text-slate-200 hover:text-white border border-slate-700 transition cursor-pointer"
                >
                  Logout
                </button>
              </div>
            </div>
          </header>
        )}

        {/* User Cart Drawer / Panel */}
        {user && !canManageInventory && showCartDrawer && (
          <section className="w-full rounded-2xl bg-slate-900 border border-emerald-500/50 p-5 sm:p-6 space-y-4 shadow-xl">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-3">
              <div>
                <h2 className="text-base sm:text-lg font-bold text-white">
                  My Shopping Cart ({cart.length} item(s) • {cartTotalUnits} unit(s))
                </h2>
                <p className="text-xs text-slate-400">
                  Review individual prices &amp; quantities, remove items if needed, then place 1 combined Cart Order (sends 1 notification).
                </p>
              </div>
              <div className="flex items-center gap-2">
                {cart.length > 0 && (
                  <button
                    type="button"
                    onClick={handleClearCart}
                    className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-rose-600/20 hover:bg-rose-600 text-rose-300 hover:text-white border border-rose-500/35 cursor-pointer"
                  >
                    Clear Cart
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setShowCartDrawer(false)}
                  className="px-3 py-1.5 rounded-lg text-xs bg-slate-800 border border-slate-700 text-slate-300 cursor-pointer"
                >
                  Close Cart
                </button>
              </div>
            </div>

            {cart.length === 0 ? (
              <div className="text-xs text-slate-400 py-6 text-center rounded-xl bg-slate-950 border border-slate-800">
                Your cart is empty. Click <strong>Add to Cart</strong> on any product below.
              </div>
            ) : (
              <>
                <div className="divide-y divide-slate-800 rounded-xl border border-slate-800 bg-slate-950 overflow-hidden">
                  {cart.map((entry) => {
                    const lineTotal = Number(entry.unitPrice || 0) * Number(entry.qty || 0);
                    return (
                      <div
                        key={entry.itemId}
                        className="p-3.5 flex flex-wrap items-center justify-between gap-4 text-xs sm:text-sm"
                      >
                        <div className="space-y-0.5">
                          <div className="font-bold text-white">
                            {entry.itemTitle}{" "}
                            <span className="text-xs font-mono text-indigo-300">({entry.itemCode})</span>
                          </div>
                          <div className="text-xs text-slate-400 font-mono">
                            Unit Price: ${Number(entry.unitPrice || 0).toFixed(2)}
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-4">
                          <div className="flex items-center gap-1.5">
                            <span className="text-xs text-slate-400">Qty:</span>
                            <input
                              type="number"
                              min="1"
                              max={entry.maxAvailable || 9999}
                              value={entry.qty}
                              onChange={(e) => handleUpdateCartQty(entry.itemId, e.target.value)}
                              className="w-16 px-2 py-1 rounded-lg text-xs font-mono text-center bg-slate-900 border border-slate-700 text-white"
                            />
                          </div>

                          <div className="text-right min-w-[90px]">
                            <div className="text-[10px] text-slate-400 uppercase">Item Total</div>
                            <div className="font-mono font-bold text-emerald-400">${lineTotal.toFixed(2)}</div>
                          </div>

                          <button
                            type="button"
                            onClick={() => handleRemoveFromCart(entry.itemId)}
                            className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-rose-600/20 hover:bg-rose-600 text-rose-300 hover:text-white border border-rose-500/30 cursor-pointer"
                          >
                            Remove
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div className="p-4 rounded-xl bg-slate-950 border border-emerald-500/40 flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <div className="text-xs uppercase tracking-wider text-slate-400 font-semibold">
                      Combined Cart Total ({cart.length} line(s) • {cartTotalUnits} unit(s))
                    </div>
                    <div className="text-2xl font-extrabold font-mono text-emerald-400 mt-0.5">
                      ${cartTotalAmount.toFixed(2)}
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={submittingCart || isCurrentUserRestricted}
                    onClick={handleSubmitCartOrder}
                    className="px-6 py-3 rounded-xl text-xs sm:text-sm font-extrabold bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 text-white cursor-pointer"
                  >
                    {submittingCart
                      ? "Sending Cart Order..."
                      : `Place Cart Order — $${cartTotalAmount.toFixed(2)} (1 Alert)`}
                  </button>
                </div>
              </>
            )}
          </section>
        )}

        {user && showNotificationsPanel && (
          <section className="w-full rounded-2xl bg-slate-900 border border-indigo-500/45 p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-3">
              <div>
                <h2 className="text-base font-bold text-white">
                  Notifications ({unreadNotificationsCount} Unread / {notifications.length} Total)
                </h2>
                <p className="text-xs text-slate-400">
                  1 notification per Cart Order, order approvals, receipts, and stock alerts
                </p>
              </div>
              <div className="flex items-center gap-2">
                {unreadNotificationsCount > 0 && (
                  <button
                    type="button"
                    onClick={handleMarkAllNotificationsRead}
                    className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-indigo-600 hover:bg-indigo-500 text-white cursor-pointer"
                  >
                    Mark All Read
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setShowNotificationsPanel(false)}
                  className="px-3 py-1.5 rounded-lg text-xs bg-slate-800 border border-slate-700 text-slate-300 cursor-pointer"
                >
                  Close
                </button>
              </div>
            </div>

            {notifications.length === 0 ? (
              <div className="text-xs text-slate-400 py-3">No notifications yet.</div>
            ) : (
              <div className="space-y-2 max-h-72 overflow-y-auto">
                {notifications.map((n) => (
                  <div
                    key={n._id}
                    className={`p-3 rounded-xl border flex flex-wrap items-center justify-between gap-3 text-xs ${
                      n.read ? "bg-slate-950/60 border-slate-800 text-slate-400" : "bg-indigo-950/35 border-indigo-500/40 text-white"
                    }`}
                  >
                    <div>
                      <div className="font-bold">{n.title}</div>
                      <div className="text-slate-300">{n.message}</div>
                      <div className="text-[10px] text-slate-500">{formatDateTime(n.createdAt)}</div>
                    </div>
                    {!n.read ? (
                      <button
                        type="button"
                        onClick={() => handleMarkNotificationRead(n._id)}
                        className="px-2.5 py-1 rounded-lg bg-indigo-600/25 hover:bg-indigo-600 text-indigo-200 hover:text-white font-semibold cursor-pointer"
                      >
                        Mark Read
                      </button>
                    ) : (
                      <span className="text-[11px] text-emerald-400 font-semibold">Read</span>
                    )}
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

        {(isApprovedAdmin || hasOwnerControl) && showUsersPanel && (
          <section className="w-full rounded-2xl bg-slate-900 border border-indigo-500/35 p-6 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-4">
              <div>
                <h2 className="text-lg font-bold text-white">
                  Admins &amp; Users ({adminAccounts.length} Admins • {standardUserAccounts.length} Users)
                </h2>
                <p className="text-xs text-slate-400">
                  Owner can promote Users to Admin, remove Admin role, restrict Users/Admins, or allow an Admin to act as Owner when Owner is absent
                </p>
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  placeholder="Search name or email..."
                  value={userSearch}
                  onChange={(e) => setUserSearch(e.target.value)}
                  className="w-56 px-3.5 py-1.5 rounded-lg text-xs bg-slate-950 border border-slate-700 text-white outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowUsersPanel(false)}
                  className="px-3 py-1.5 rounded-lg text-xs bg-slate-800 border border-slate-700 text-slate-300 cursor-pointer"
                >
                  Close
                </button>
              </div>
            </div>

            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-amber-400" />
                <h3 className="text-sm font-extrabold uppercase tracking-wider text-amber-300">
                  Admins ({adminAccounts.length})
                </h3>
              </div>

              {adminAccounts.length === 0 ? (
                <div className="text-xs text-slate-400 p-3 rounded-xl bg-slate-950/60 border border-slate-800">
                  No admin accounts found.
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                  {adminAccounts.map((u) => (
                    <div
                      key={u._id}
                      className="p-4 rounded-xl bg-slate-950 border border-amber-500/25 flex flex-col justify-between gap-3"
                    >
                      <div className="space-y-1">
                        <div className="flex items-center justify-between gap-2">
                          <div className="font-bold text-sm text-white">{u.name}</div>
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase border ${roleBadgeClass(
                              u.role
                            )}`}
                          >
                            {u.role === "pending_admin" ? "Pending Admin" : u.role}
                          </span>
                        </div>
                        <div className="text-xs text-slate-400">{u.email}</div>
                        {u.role === "admin" && (
                          <div className="text-[11px] text-fuchsia-300">
                            Acting Owner When Absent: <strong>{u.actingAsOwnerWhenAbsent ? "Allowed" : "No"}</strong>
                          </div>
                        )}
                        {u.isRestricted && (
                          <div className="text-[11px] text-rose-300">
                            Restricted: {u.restrictionReason || "Restricted"}
                          </div>
                        )}
                      </div>

                      {hasOwnerControl && u.role === "pending_admin" && (
                        <div className="flex gap-2 pt-2 border-t border-slate-800">
                          <button
                            type="button"
                            onClick={() => handleApproveAdmin(u._id, "approve")}
                            className="flex-1 py-1.5 rounded-lg text-xs font-bold bg-emerald-600 hover:bg-emerald-500 text-white cursor-pointer"
                          >
                            Approve Admin
                          </button>
                          <button
                            type="button"
                            onClick={() => handleApproveAdmin(u._id, "reject")}
                            className="flex-1 py-1.5 rounded-lg text-xs font-semibold bg-rose-600/20 hover:bg-rose-600 text-rose-300 hover:text-white cursor-pointer"
                          >
                            Decline
                          </button>
                        </div>
                      )}

                      {hasOwnerControl && u.role === "admin" && (
                        <div className="pt-2 border-t border-slate-800 flex flex-wrap gap-2">
                          <button
                            type="button"
                            onClick={() => handleToggleActingOwner(u, !u.actingAsOwnerWhenAbsent)}
                            className={`flex-1 py-1.5 px-2 rounded-lg text-xs font-bold border cursor-pointer ${
                              u.actingAsOwnerWhenAbsent
                                ? "bg-fuchsia-600/25 hover:bg-fuchsia-600 text-fuchsia-200 hover:text-white border-fuchsia-500/40"
                                : "bg-indigo-600/20 hover:bg-indigo-600 text-indigo-200 hover:text-white border-indigo-500/40"
                            }`}
                          >
                            {u.actingAsOwnerWhenAbsent ? "Revoke Acting Owner" : "Allow Acting Owner"}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDemoteAdmin(u)}
                            className="py-1.5 px-2.5 rounded-lg text-xs font-semibold bg-slate-800 hover:bg-amber-600 text-slate-200 hover:text-white border border-slate-700 cursor-pointer"
                          >
                            Remove Admin
                          </button>
                        </div>
                      )}

                      {canRestrictTarget(u) && (
                        <div className="pt-2 border-t border-slate-800 space-y-1.5">
                          {!u.isRestricted ? (
                            <>
                              <input
                                type="text"
                                placeholder="Reason for restriction..."
                                value={restrictReasonMap[u._id] || ""}
                                onChange={(e) =>
                                  setRestrictReasonMap((prev) => ({ ...prev, [u._id]: e.target.value }))
                                }
                                className="w-full px-2.5 py-1 rounded-lg text-xs bg-slate-900 border border-slate-700 text-white outline-none"
                              />
                              <button
                                type="button"
                                onClick={() => handleToggleRestrict(u, true)}
                                className="w-full py-1 rounded-lg text-xs font-semibold bg-amber-600/20 hover:bg-amber-600 text-amber-200 hover:text-white border border-amber-500/30 cursor-pointer"
                              >
                                Restrict Admin
                              </button>
                            </>
                          ) : (
                            <button
                              type="button"
                              onClick={() => handleToggleRestrict(u, false)}
                              className="w-full py-1 rounded-lg text-xs font-semibold bg-emerald-600/20 hover:bg-emerald-600 text-emerald-200 hover:text-white border border-emerald-500/30 cursor-pointer"
                            >
                              Unrestrict Admin
                            </button>
                          )}
                        </div>
                      )}

                      {canBanDeleteTarget(u) && (
                        <div className="pt-2 border-t border-slate-800 space-y-1.5">
                          <input
                            type="text"
                            placeholder="Reason to ban/delete admin..."
                            value={banReasonMap[u._id] || ""}
                            onChange={(e) => setBanReasonMap((prev) => ({ ...prev, [u._id]: e.target.value }))}
                            className="w-full px-2.5 py-1 rounded-lg text-xs bg-slate-900 border border-rose-500/30 text-white outline-none"
                          />
                          <label className="flex items-center gap-1.5 text-[11px] text-rose-200">
                            <input
                              type="checkbox"
                              checked={Boolean(banApprovedMap[u._id])}
                              onChange={(e) =>
                                setBanApprovedMap((prev) => ({ ...prev, [u._id]: e.target.checked }))
                              }
                            />
                            <span>Owner confirms delete</span>
                          </label>
                          <button
                            type="button"
                            onClick={() => handleBanDeleteUser(u)}
                            className="w-full py-1 rounded-lg text-xs font-bold bg-rose-600 hover:bg-rose-500 text-white cursor-pointer"
                          >
                            Ban &amp; Delete Admin
                          </button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="space-y-3 pt-2 border-t border-slate-800">
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-sky-400" />
                <h3 className="text-sm font-extrabold uppercase tracking-wider text-sky-300">
                  Users ({standardUserAccounts.length})
                </h3>
              </div>

              {standardUserAccounts.length === 0 ? (
                <div className="text-xs text-slate-400 p-3 rounded-xl bg-slate-950/60 border border-slate-800">
                  No standard user accounts found.
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                  {standardUserAccounts.map((u) => (
                    <div
                      key={u._id}
                      className="p-4 rounded-xl bg-slate-950 border border-sky-500/25 flex flex-col justify-between gap-3"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <div className="font-bold text-sm text-white">{u.name}</div>
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase border ${roleBadgeClass(
                              u.role
                            )}`}
                          >
                            {u.role}
                          </span>
                        </div>
                        <div className="text-xs text-slate-400">{u.email}</div>
                        {u.isRestricted && (
                          <div className="text-[11px] text-rose-300 mt-1">
                            Restricted: {u.restrictionReason || "Restricted"}
                          </div>
                        )}
                      </div>

                      {hasOwnerControl && (
                        <div className="flex flex-wrap gap-2 pt-2 border-t border-slate-800">
                          <button
                            type="button"
                            onClick={() => handleMakeUserAdmin(u._id, true)}
                            className="flex-1 py-1.5 px-2 rounded-lg text-xs font-bold bg-emerald-600 hover:bg-emerald-500 text-white cursor-pointer"
                          >
                            Make Admin
                          </button>
                          <button
                            type="button"
                            onClick={() => handleToggleActingOwner(u, true)}
                            className="py-1.5 px-2.5 rounded-lg text-xs font-semibold bg-fuchsia-600/20 hover:bg-fuchsia-600 text-fuchsia-200 hover:text-white border border-fuchsia-500/35 cursor-pointer"
                          >
                            Admin + Acting Owner
                          </button>
                        </div>
                      )}

                      {canRestrictTarget(u) && (
                        <div className="pt-2 border-t border-slate-800 space-y-1.5">
                          {!u.isRestricted ? (
                            <>
                              <input
                                type="text"
                                placeholder="Reason for restriction..."
                                value={restrictReasonMap[u._id] || ""}
                                onChange={(e) =>
                                  setRestrictReasonMap((prev) => ({ ...prev, [u._id]: e.target.value }))
                                }
                                className="w-full px-2.5 py-1 rounded-lg text-xs bg-slate-900 border border-slate-700 text-white outline-none"
                              />
                              <button
                                type="button"
                                onClick={() => handleToggleRestrict(u, true)}
                                className="w-full py-1 rounded-lg text-xs font-semibold bg-amber-600/20 hover:bg-amber-600 text-amber-200 hover:text-white border border-amber-500/30 cursor-pointer"
                              >
                                Restrict User
                              </button>
                            </>
                          ) : (
                            <button
                              type="button"
                              onClick={() => handleToggleRestrict(u, false)}
                              className="w-full py-1 rounded-lg text-xs font-semibold bg-emerald-600/20 hover:bg-emerald-600 text-emerald-200 hover:text-white border border-emerald-500/30 cursor-pointer"
                            >
                              Unrestrict User
                            </button>
                          )}
                        </div>
                      )}

                      {canBanDeleteTarget(u) && (
                        <div className="pt-2 border-t border-slate-800 space-y-1.5">
                          <input
                            type="text"
                            placeholder="Reason to ban/delete user..."
                            value={banReasonMap[u._id] || ""}
                            onChange={(e) => setBanReasonMap((prev) => ({ ...prev, [u._id]: e.target.value }))}
                            className="w-full px-2.5 py-1 rounded-lg text-xs bg-slate-900 border border-rose-500/30 text-white outline-none"
                          />
                          <label className="flex items-center gap-1.5 text-[11px] text-rose-200">
                            <input
                              type="checkbox"
                              checked={Boolean(banApprovedMap[u._id])}
                              onChange={(e) =>
                                setBanApprovedMap((prev) => ({ ...prev, [u._id]: e.target.checked }))
                              }
                            />
                            <span>Owner confirms ban &amp; delete</span>
                          </label>
                          <button
                            type="button"
                            onClick={() => handleBanDeleteUser(u)}
                            className="w-full py-1 rounded-lg text-xs font-bold bg-rose-600 hover:bg-rose-500 text-white cursor-pointer"
                          >
                            Ban &amp; Delete User
                          </button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>
        )}

        {user && showMyActivityPanel && (
          <section className="w-full rounded-2xl bg-slate-900 border border-sky-500/40 p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-3">
              <div>
                <h2 className="text-base font-bold text-white">My Activity ({filteredMyActivity.length})</h2>
                <p className="text-xs text-slate-400">Your personal orders, bills received/issued, and actions</p>
              </div>
              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="Search my activity..."
                  value={myActivitySearch}
                  onChange={(e) => setMyActivitySearch(e.target.value)}
                  className="w-56 px-3 py-1.5 rounded-lg text-xs bg-slate-950 border border-slate-700 text-white outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowMyActivityPanel(false)}
                  className="px-3 py-1.5 rounded-lg text-xs bg-slate-800 border border-slate-700 text-slate-300 cursor-pointer"
                >
                  Close
                </button>
              </div>
            </div>
            <div className="space-y-2 max-h-72 overflow-y-auto">
              {filteredMyActivity.map((act, idx) => (
                <div
                  key={act._id || idx}
                  className="p-3 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-between gap-3 text-xs"
                >
                  <div>
                    <div className="font-bold text-white">{act.title}</div>
                    <div className="text-slate-400">{act.details}</div>
                  </div>
                  <div className="text-[11px] font-mono text-slate-500">{formatDateTime(act.createdAt)}</div>
                </div>
              ))}
            </div>
          </section>
        )}

        {hasOwnerControl && showSalesReportPanel && (
          <section className="w-full rounded-2xl bg-slate-900 border border-cyan-500/40 p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-3">
              <div>
                <h2 className="text-base font-bold text-white">
                  Sales &amp; Admin Performance Report ({filteredReceipts.length})
                </h2>
                <p className="text-xs text-slate-400">
                  Shows who sold each item, to whom, total bill, and exact date/time
                </p>
              </div>
              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="Search admin, buyer, or bill..."
                  value={salesSearch}
                  onChange={(e) => setSalesSearch(e.target.value)}
                  className="w-60 px-3 py-1.5 rounded-lg text-xs bg-slate-950 border border-slate-700 text-white outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowSalesReportPanel(false)}
                  className="px-3 py-1.5 rounded-lg text-xs bg-slate-800 border border-slate-700 text-slate-300 cursor-pointer"
                >
                  Close
                </button>
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 max-h-96 overflow-y-auto">
              {filteredReceipts.map((r) => renderBillReceiptCard(r))}
            </div>
          </section>
        )}

        {hasOwnerControl && showStockReportPanel && (
          <section className="w-full rounded-2xl bg-slate-900 border border-rose-500/40 p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-3">
              <h2 className="text-base font-bold text-white">
                Owner Stock Reports ({filteredStockReports.length})
              </h2>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={handleDownloadStockReportsCsv}
                  className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-emerald-600 text-white cursor-pointer"
                >
                  Export CSV
                </button>
                <button
                  type="button"
                  onClick={() => setShowStockReportPanel(false)}
                  className="px-3 py-1.5 rounded-lg text-xs bg-slate-800 border border-slate-700 text-slate-300 cursor-pointer"
                >
                  Close
                </button>
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 max-h-72 overflow-y-auto">
              {filteredStockReports.map((rep) => (
                <div key={rep._id} className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 text-xs space-y-1">
                  <div className="font-bold text-white">
                    {rep.itemTitle} — Left: {rep.remainingQty}
                  </div>
                  <div className="text-slate-400">{rep.notes}</div>
                  <div className="text-[10px] font-mono text-slate-500">{formatDateTime(rep.createdAt)}</div>
                  {!rep.acknowledged && (
                    <button
                      type="button"
                      onClick={() => handleAcknowledgeStockReport(rep._id)}
                      className="px-2 py-0.5 rounded bg-indigo-600 text-white text-[10px] cursor-pointer"
                    >
                      Mark Reviewed
                    </button>
                  )}
                </div>
              ))}
            </div>
          </section>
        )}

        {hasOwnerControl && showAuditPanel && (
          <section className="w-full rounded-2xl bg-slate-900 border border-amber-500/40 p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-3">
              <h2 className="text-base font-bold text-white">All System Logs ({filteredAuditLogs.length})</h2>
              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="Search logs..."
                  value={logSearch}
                  onChange={(e) => setLogSearch(e.target.value)}
                  className="w-56 px-3 py-1.5 rounded-lg text-xs bg-slate-950 border border-slate-700 text-white outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowAuditPanel(false)}
                  className="px-3 py-1.5 rounded-lg text-xs bg-slate-800 border border-slate-700 text-slate-300 cursor-pointer"
                >
                  Close
                </button>
              </div>
            </div>
            <div className="space-y-2 max-h-72 overflow-y-auto">
              {filteredAuditLogs.map((log) => (
                <div
                  key={log._id}
                  className="p-3 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-between gap-3 text-xs"
                >
                  <div>
                    <span className="font-bold text-white">{log.actorName}</span> •{" "}
                    <span className="text-indigo-300 font-mono">{log.action}</span> •{" "}
                    <span className="text-emerald-300">{log.itemTitle}</span>
                    <div className="text-slate-400">{log.details}</div>
                  </div>
                  <div className="text-[11px] font-mono text-slate-500">{formatDateTime(log.createdAt)}</div>
                </div>
              ))}
            </div>
          </section>
        )}

        {canManageInventory && showCsvModal && (
          <section className="w-full rounded-2xl bg-slate-900 border border-emerald-500/45 p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h2 className="text-base font-bold text-white">Custom CSV Export</h2>
              <button
                type="button"
                onClick={() => setShowCsvModal(false)}
                className="px-3 py-1 rounded-lg text-xs bg-slate-800 border border-slate-700 text-slate-300 cursor-pointer"
              >
                Close
              </button>
            </div>
            <form onSubmit={handleConfirmDownloadCsv} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <select
                  value={csvCategory}
                  onChange={(e) => setCsvCategory(e.target.value)}
                  className="px-3 py-2 rounded-lg text-sm bg-slate-950 border border-slate-800 text-white"
                >
                  <option value="All">All Categories ({items.length})</option>
                  {allCategoryNames.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
                <select
                  value={csvStockFilter}
                  onChange={(e) => setCsvStockFilter(e.target.value)}
                  className="px-3 py-2 rounded-lg text-sm bg-slate-950 border border-slate-800 text-white"
                >
                  <option value="all">All Stock</option>
                  <option value="low">Low Stock</option>
                  <option value="high">In Stock</option>
                  <option value="out">Depleted</option>
                </select>
                <select
                  value={csvSortBy}
                  onChange={(e) => setCsvSortBy(e.target.value)}
                  className="px-3 py-2 rounded-lg text-sm bg-slate-950 border border-slate-800 text-white"
                >
                  <option value="category">Category</option>
                  <option value="title">Title</option>
                  <option value="price-desc">Price High-&gt;Low</option>
                  <option value="qty-asc">Qty Low-&gt;High</option>
                </select>
              </div>
              <button
                type="submit"
                className="px-5 py-2 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-500 text-white cursor-pointer"
              >
                Download CSV ({customCsvSelection.length})
              </button>
            </form>
          </section>
        )}

        {canManageInventory && showAnalyticsPanel && (
          <section className="w-full rounded-2xl bg-slate-900 border border-indigo-500/35 p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h2 className="text-base font-bold text-white">Category Percentage Analytics</h2>
              <div className="flex gap-2">
                {["items", "units", "value"].map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setGraphMetric(m)}
                    className={`px-3 py-1 rounded-lg text-xs font-semibold cursor-pointer ${
                      graphMetric === m ? "bg-indigo-600 text-white" : "bg-slate-800 text-slate-400"
                    }`}
                  >
                    {m.toUpperCase()} %
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => setShowAnalyticsPanel(false)}
                  className="px-3 py-1 rounded-lg text-xs bg-slate-800 border border-slate-700 text-slate-300 cursor-pointer"
                >
                  Close
                </button>
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {categoryAnalytics.map((row) => {
                const pct = graphMetric === "items" ? row.itemPct : graphMetric === "units" ? row.unitPct : row.valuePct;
                return (
                  <div key={row.category} className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
                    <div className="flex justify-between text-xs font-bold">
                      <span>{row.category}</span>
                      <span className="text-indigo-300 font-mono">{pct.toFixed(1)}%</span>
                    </div>
                    <div className="w-full h-2 rounded-full bg-slate-900 overflow-hidden">
                      <div className={`h-full bg-gradient-to-r ${row.gradient}`} style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {user && showProfileModal && (
          <section className="w-full rounded-2xl bg-slate-900 border border-purple-500/40 p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h2 className="text-base font-bold text-white">Account Settings</h2>
              <button
                type="button"
                onClick={() => setShowProfileModal(false)}
                className="px-3 py-1 rounded-lg text-xs bg-slate-800 border border-slate-700 text-slate-300 cursor-pointer"
              >
                Close
              </button>
            </div>
            <form onSubmit={handleUpdateProfile} className="grid grid-cols-1 md:grid-cols-5 gap-3 items-end">
              <input
                type="text"
                value={profileName}
                onChange={(e) => setProfileName(e.target.value)}
                placeholder="Name"
                className="px-3 py-2 rounded-lg text-sm bg-slate-950 border border-slate-800 text-white"
              />
              <input
                type="email"
                required
                value={profileEmail}
                onChange={(e) => setProfileEmail(e.target.value)}
                placeholder="Email"
                className="px-3 py-2 rounded-lg text-sm bg-slate-950 border border-slate-800 text-white"
              />
              <input
                type="password"
                required
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                placeholder="Current Password *"
                className="px-3 py-2 rounded-lg text-sm bg-slate-950 border border-amber-500/40 text-white"
              />
              <input
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="New Password"
                className="px-3 py-2 rounded-lg text-sm bg-slate-950 border border-slate-800 text-white"
              />
              <button
                type="submit"
                className="py-2.5 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-500 font-semibold text-sm text-white cursor-pointer"
              >
                Save
              </button>
            </form>
          </section>
        )}

        {!user ? (
          <section className="flex-1 flex items-center justify-center py-4 px-2">
            <div className="w-full max-w-5xl rounded-3xl grid grid-cols-1 lg:grid-cols-12 border border-slate-800 bg-slate-900/90 shadow-2xl overflow-hidden">
              <div className="lg:col-span-5 p-6 sm:p-8 bg-gradient-to-br from-slate-950 via-slate-900 to-indigo-950/50 flex flex-col justify-between border-b lg:border-b-0 lg:border-r border-slate-800/90 space-y-6">
                <div className="space-y-3">
                  <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-500/15 border border-indigo-400/30 text-indigo-300 text-xs font-semibold">
                    <span className="w-2 h-2 rounded-full bg-indigo-400" />
                    Workspace Platform
                  </div>
                  <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight text-white leading-tight">
                    Store Command
                  </h1>
                  <p className="text-xs sm:text-sm text-slate-300/90 leading-relaxed">
                    Inventory tracking, multi-item cart checkout, real-time stock limits, itemized receipts, and role controls.
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div className="p-3 rounded-xl bg-slate-900/80 border border-slate-800/90">
                    <div className="text-xs font-semibold text-indigo-300">Cart Checkout</div>
                    <div className="text-[11px] text-slate-400 mt-0.5">
                      Combined cart order &amp; alert.
                    </div>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-900/80 border border-slate-800/90">
                    <div className="text-xs font-semibold text-emerald-300">Stock Guard</div>
                    <div className="text-[11px] text-slate-400 mt-0.5">
                      Live stock limits &amp; low alerts.
                    </div>
                  </div>
                </div>
              </div>

              <div className="lg:col-span-7 p-6 sm:p-8 flex flex-col justify-center space-y-4 bg-slate-900/95">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h2 className="text-xl font-bold tracking-tight text-white">
                      {authMode === "login"
                        ? "Welcome back"
                        : authMode === "register"
                        ? "Create an account"
                        : "Owner sign in"}
                    </h2>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowForgotBox((v) => !v)}
                    className="text-xs font-semibold text-indigo-300 hover:text-indigo-200 underline cursor-pointer"
                  >
                    {showForgotBox ? "Hide Reset" : "Reset Credentials"}
                  </button>
                </div>

                <div className="flex gap-1.5 rounded-xl bg-slate-950 p-1 border border-slate-800 text-xs sm:text-sm">
                  {["login", "register", "owner"].map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setAuthMode(m)}
                      className={`flex-1 py-2 px-2.5 rounded-lg font-semibold transition cursor-pointer ${
                        authMode === m
                          ? "bg-indigo-600 text-white shadow"
                          : "text-slate-400 hover:text-white"
                      }`}
                    >
                      {m === "login" ? "Login" : m === "register" ? "Register" : "Owner Login"}
                    </button>
                  ))}
                </div>

                <form onSubmit={handleAuth} className="space-y-3">
                  {(authMode === "register" || authMode === "owner") && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="space-y-1">
                        <label className="text-xs font-medium text-slate-300">Full Name</label>
                        <input
                          type="text"
                          placeholder="Full name"
                          value={name}
                          onChange={(e) => setName(e.target.value)}
                          className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 focus:border-indigo-500 text-sm text-white outline-none"
                        />
                      </div>
                      {authMode === "owner" && (
                        <div className="space-y-1">
                          <label className="text-xs font-medium text-fuchsia-300">Owner Key</label>
                          <input
                            type="password"
                            required
                            placeholder="Owner key"
                            value={ownerKey}
                            onChange={(e) => setOwnerKey(e.target.value)}
                            className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-fuchsia-500/45 focus:border-fuchsia-400 text-sm text-white outline-none"
                          />
                        </div>
                      )}
                      {authMode === "register" && (
                        <div className="space-y-1">
                          <label className="text-xs font-medium text-slate-300">Email Address</label>
                          <input
                            type="email"
                            required
                            placeholder="name@example.com"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 focus:border-indigo-500 text-sm text-white outline-none"
                          />
                        </div>
                      )}
                    </div>
                  )}

                  {authMode !== "register" && (
                    <div className="space-y-1">
                      <label className="text-xs font-medium text-slate-300">Email Address</label>
                      <input
                        type="email"
                        required
                        placeholder="name@example.com"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 focus:border-indigo-500 text-sm text-white outline-none"
                      />
                    </div>
                  )}

                  <div className="space-y-1">
                    <label className="text-xs font-medium text-slate-300">Password</label>
                    <div className="relative">
                      <input
                        type={showPassword ? "text" : "password"}
                        required
                        placeholder="Enter password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className="w-full px-3.5 py-2.5 pr-14 rounded-xl bg-slate-950 border border-slate-800 focus:border-indigo-500 text-sm text-white outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((v) => !v)}
                        className="absolute right-3 top-2.5 text-xs font-semibold text-indigo-400 hover:text-indigo-300 cursor-pointer"
                      >
                        {showPassword ? "Hide" : "Show"}
                      </button>
                    </div>
                  </div>

                  {authMode === "register" && (
                    <label className="flex items-center gap-2 text-xs text-slate-300 rounded-xl bg-slate-950 px-3.5 py-2.5 border border-slate-800 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={requestAdmin}
                        onChange={(e) => setRequestAdmin(e.target.checked)}
                        className="rounded"
                      />
                      <span>Request Admin privileges (requires Owner approval)</span>
                    </label>
                  )}

                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full py-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 font-bold text-sm text-white shadow-lg shadow-indigo-600/20 transition cursor-pointer"
                  >
                    {loading ? "Signing in..." : "Continue ->"}
                  </button>
                </form>

                {showForgotBox && (
                  <form
                    onSubmit={handleResetForgottenCredentials}
                    className="p-3.5 rounded-xl bg-slate-950 border border-indigo-500/30 grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs"
                  >
                    <input
                      type="email"
                      value={forgotCurrentEmail}
                      onChange={(e) => setForgotCurrentEmail(e.target.value)}
                      placeholder="Current email"
                      className="px-3 py-2 rounded-lg bg-slate-900 border border-slate-800 text-white"
                    />
                    <input
                      type="password"
                      value={forgotOwnerKey}
                      onChange={(e) => setForgotOwnerKey(e.target.value)}
                      placeholder="Owner Key (for Owner)"
                      className="px-3 py-2 rounded-lg bg-slate-900 border border-slate-800 text-white"
                    />
                    <input
                      type="email"
                      value={forgotNewEmail}
                      onChange={(e) => setForgotNewEmail(e.target.value)}
                      placeholder="New email (optional)"
                      className="px-3 py-2 rounded-lg bg-slate-900 border border-slate-800 text-white"
                    />
                    <input
                      type="password"
                      value={forgotNewPassword}
                      onChange={(e) => setForgotNewPassword(e.target.value)}
                      placeholder="New password"
                      className="px-3 py-2 rounded-lg bg-slate-900 border border-slate-800 text-white"
                    />
                    <button
                      type="submit"
                      className="sm:col-span-2 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold cursor-pointer"
                    >
                      Save New Credentials
                    </button>
                  </form>
                )}
              </div>
            </div>
          </section>
        ) : (
          <div className="w-full space-y-5">
            {canManageInventory && (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <button
                  type="button"
                  onClick={() => setStockFilter("all")}
                  className="text-left rounded-2xl bg-slate-900/90 hover:border-indigo-500/50 border border-slate-800 p-5 transition cursor-pointer"
                >
                  <div className="text-[11px] uppercase tracking-wider text-slate-400 font-semibold">Total Products</div>
                  <div className="text-3xl font-extrabold font-mono text-white mt-2">{stats.count}</div>
                  <div className="text-xs text-slate-400 mt-1">Across {stats.categories} categories</div>
                </button>

                <div className="rounded-2xl bg-slate-900/90 border border-slate-800 p-5">
                  <div className="text-[11px] uppercase tracking-wider text-slate-400 font-semibold">Total Stock Units</div>
                  <div className="text-3xl font-extrabold font-mono text-indigo-400 mt-2">{stats.qty}</div>
                  <div className="text-xs text-slate-400 mt-1">{stats.depleted} depleted</div>
                </div>

                <div className="rounded-2xl bg-slate-900/90 border border-slate-800 p-5">
                  <div className="text-[11px] uppercase tracking-wider text-slate-400 font-semibold">Orders &amp; Bills</div>
                  <div className="text-3xl font-extrabold font-mono text-emerald-400 mt-2">
                    {orders.length} / {receipts.length}
                  </div>
                  <div className="text-xs text-slate-400 mt-1">Total orders &amp; bills</div>
                </div>

                <button
                  type="button"
                  onClick={handleActivateLowStockOnly}
                  className={`text-left rounded-2xl p-5 border transition cursor-pointer ${
                    stockFilter === "low"
                      ? "bg-amber-950/50 border-amber-400"
                      : "bg-slate-900/90 hover:border-amber-500/50 border-slate-800"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] uppercase tracking-wider text-amber-300 font-bold">
                      Low Stock Alerts
                    </span>
                    <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-200 border border-amber-500/40">
                      {stockFilter === "low" ? "FILTERED" : "CLICK TO VIEW"}
                    </span>
                  </div>
                  <div className="text-3xl font-extrabold font-mono text-amber-400 mt-2">{stats.lowStock}</div>
                  <div className="text-xs text-slate-400 mt-1">1–4 units (click for low-stock list)</div>
                </button>
              </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
              <section className="lg:col-span-6 rounded-2xl bg-slate-900/90 border border-slate-800 p-4 sm:p-5 space-y-3">
                <div className="flex items-center justify-between gap-2 border-b border-slate-800 pb-2.5">
                  <div>
                    <h2 className="text-sm sm:text-base font-bold text-white">
                      {canProcessOrdersAndSales
                        ? `Customer Orders (${orders.length})`
                        : `My Orders (${orders.length})`}
                    </h2>
                  </div>
                  <button
                    type="button"
                    onClick={() => setOrdersMinimized((v) => !v)}
                    className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 cursor-pointer"
                  >
                    {ordersMinimized ? "Expand" : "Minimize"}
                  </button>
                </div>

                {!ordersMinimized && (
                  orders.length === 0 ? (
                    <div className="text-xs text-slate-400 py-3">No orders yet.</div>
                  ) : (
                    <div className="space-y-2.5 max-h-72 overflow-y-auto">
                      {orders.map((ord) => {
                        const hasLines = Array.isArray(ord.items) && ord.items.length > 0;
                        return (
                          <div
                            key={ord._id}
                            className="p-3 rounded-xl bg-slate-950 border border-slate-800 flex flex-col gap-2 text-xs"
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="font-mono font-bold text-indigo-300">{ord.orderCode}</span>
                                <span className="font-bold text-white">
                                  {hasLines
                                    ? `Cart (${ord.items.length} items • ${ord.qty} units)`
                                    : `${ord.itemTitle} • Qty: ${ord.qty}`}
                                </span>
                                <span
                                  className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase border ${orderStatusBadge(
                                    ord.status
                                  )}`}
                                >
                                  {ord.status}
                                </span>
                              </div>
                              <div className="font-mono font-bold text-emerald-400">
                                Total: ${Number(ord.totalPrice || 0).toFixed(2)}
                              </div>
                            </div>

                            {hasLines && (
                              <div className="bg-slate-900/80 rounded-lg border border-slate-800 p-2 space-y-1 text-[11px]">
                                {ord.items.map((line, i) => (
                                  <div key={`${ord._id}-l-${i}`} className="flex justify-between text-slate-300">
                                    <span>
                                      {line.itemTitle} <span className="font-mono text-slate-500">({line.itemCode})</span> ×{" "}
                                      <strong>{line.qty}</strong> @ ${Number(line.unitPrice || 0).toFixed(2)}
                                    </span>
                                    <span className="font-mono text-emerald-300">
                                      ${Number(line.lineTotal ?? Number(line.unitPrice || 0) * Number(line.qty || 0)).toFixed(2)}
                                    </span>
                                  </div>
                                ))}
                              </div>
                            )}

                            <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                              <div className="text-[11px] text-slate-400">
                                Buyer: <strong>{ord.customerName}</strong> • {formatDateTime(ord.createdAt)}
                                {ord.approvedByName ? ` • Approved by: ${ord.approvedByName}` : ""}
                                {ord.soldByName ? ` • Sold by: ${ord.soldByName}` : ""}
                              </div>

                              {canProcessOrdersAndSales && ord.status !== "sold" && ord.status !== "rejected" && (
                                <div className="flex flex-wrap gap-2">
                                  {ord.status === "pending" && (
                                    <>
                                      <button
                                        type="button"
                                        onClick={() => handleApproveOrder(ord._id)}
                                        className="px-3 py-1 rounded-lg text-xs font-bold bg-indigo-600 hover:bg-indigo-500 text-white cursor-pointer"
                                      >
                                        Approve
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => handleRejectOrder(ord._id)}
                                        className="px-3 py-1 rounded-lg text-xs font-semibold bg-rose-600/20 hover:bg-rose-600 text-rose-300 hover:text-white cursor-pointer"
                                      >
                                        Decline
                                      </button>
                                    </>
                                  )}
                                  <button
                                    type="button"
                                    onClick={() => handleCompleteSale(ord._id)}
                                    className="px-3 py-1 rounded-lg text-xs font-bold bg-emerald-600 hover:bg-emerald-500 text-white cursor-pointer"
                                  >
                                    Complete Sale &amp; Pay (${Number(ord.totalPrice || 0).toFixed(2)})
                                  </button>
                                </div>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )
                )}
              </section>

              <section className="lg:col-span-6 rounded-2xl bg-slate-900/90 border border-slate-800 p-4 sm:p-5 space-y-3">
                <div className="flex items-center justify-between gap-2 border-b border-slate-800 pb-2.5">
                  <div>
                    <h2 className="text-sm sm:text-base font-bold text-white">
                      {hasOwnerControl
                        ? `All Bills & Receipts (${receipts.length})`
                        : isApprovedAdmin
                        ? `Admin Receipts (${receipts.length})`
                        : `My Bills (${receipts.length})`}
                    </h2>
                  </div>
                  <button
                    type="button"
                    onClick={() => setReceiptsMinimized((v) => !v)}
                    className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 cursor-pointer"
                  >
                    {receiptsMinimized ? "Expand" : "Minimize"}
                  </button>
                </div>

                {!receiptsMinimized && (
                  receipts.length === 0 ? (
                    <div className="text-xs text-slate-400 py-3">No bills or receipts issued yet.</div>
                  ) : (
                    <div className="space-y-2.5 max-h-72 overflow-y-auto">
                      {receipts.map((rec) => renderBillReceiptCard(rec))}
                    </div>
                  )
                )}
              </section>
            </div>

            {canManageInventory && (
              <section className="w-full rounded-2xl bg-slate-900/90 border border-slate-800 p-4 sm:p-5 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-3">
                    <h2 className="text-sm sm:text-base font-bold text-white">
                      Recently Added Stock ({recentlyAddedStock.length})
                    </h2>
                    <button
                      type="button"
                      onClick={() => setRecentMinimized((v) => !v)}
                      className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 cursor-pointer"
                    >
                      {recentMinimized ? "Expand" : "Minimize"}
                    </button>
                  </div>
                  {!recentMinimized && !recentCleared && recentlyAddedStock.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setRecentCleared(true)}
                      className="px-2.5 py-1 rounded-lg text-xs bg-slate-800 border border-slate-700 text-slate-300 cursor-pointer"
                    >
                      Clear Feed
                    </button>
                  )}
                </div>

                {!recentMinimized && (
                  recentlyAddedStock.length === 0 ? (
                    <div className="text-xs text-slate-400 py-2">No recent stock items displayed.</div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 max-h-60 overflow-y-auto pt-2 border-t border-slate-800">
                      {recentlyAddedStock.slice(0, 12).map((rec) => (
                        <div
                          key={rec._id}
                          className="p-3 rounded-xl bg-slate-950 border border-slate-800 flex flex-col justify-between gap-1.5"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <div className="font-bold text-xs sm:text-sm text-white">{rec.title}</div>
                              <div className="text-[11px] font-mono text-indigo-300">{rec.code}</div>
                            </div>
                            <span className="px-2 py-0.5 rounded text-xs font-mono font-bold bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                              Qty: {rec.qty}
                            </span>
                          </div>
                          <div className="text-[10px] font-mono text-slate-500">
                            {formatDateTime(rec.createdAt)} • {rec.createdByName || "System"}
                          </div>
                        </div>
                      ))}
                    </div>
                  )
                )}
              </section>
            )}

            <div id="inventory-section" className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
              {canManageInventory ? (
                <div className="lg:col-span-4 lg:sticky lg:top-6 space-y-5">
                  <form
                    onSubmit={handleAddItem}
                    className="rounded-2xl bg-slate-900/90 border border-slate-800 p-5 space-y-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <h2 className="text-base font-bold text-white">Add Single Product</h2>
                      <select
                        value={addMode}
                        onChange={(e) => setAddMode(e.target.value)}
                        aria-label="Add mode"
                        className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-slate-950 border border-slate-700 text-indigo-200"
                      >
                        <option value="append">+ Add (Keep Old)</option>
                        <option value="replace">Replace Old</option>
                      </select>
                    </div>
                    <input
                      type="text"
                      required
                      placeholder="Product title *"
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white text-sm outline-none focus:border-indigo-500"
                    />
                    <div className="grid grid-cols-2 gap-2.5">
                      <select
                        value={category}
                        onChange={(e) => setCategory(e.target.value)}
                        className="px-3 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white text-xs"
                      >
                        {allCategoryNames.map((c) => (
                          <option key={c} value={c}>
                            {c}
                          </option>
                        ))}
                        <option value="__OTHER__">+ Others (Custom)</option>
                      </select>
                      <input
                        type="text"
                        placeholder="Item Code (auto)"
                        value={code}
                        onChange={(e) => setCode(e.target.value)}
                        className="px-3 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white text-xs font-mono outline-none focus:border-indigo-500"
                      />
                    </div>
                    {category === "__OTHER__" && (
                      <input
                        type="text"
                        required
                        placeholder="Custom category name *"
                        value={customCategory}
                        onChange={(e) => setCustomCategory(e.target.value)}
                        className="w-full px-3.5 py-2 rounded-xl bg-slate-950 border border-indigo-500/50 text-white text-xs"
                      />
                    )}
                    <div className="grid grid-cols-3 gap-2">
                      <input
                        type="number"
                        step="any"
                        min="0"
                        required
                        placeholder="Price ($)"
                        value={price}
                        onChange={(e) => setPrice(e.target.value)}
                        className="px-3 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white text-xs font-mono outline-none focus:border-indigo-500"
                      />
                      <input
                        type="number"
                        min="0"
                        placeholder="Stock Qty"
                        value={qty}
                        onChange={(e) => setQty(e.target.value)}
                        className="px-3 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white text-xs font-mono outline-none focus:border-indigo-500"
                      />
                      <input
                        type="number"
                        min="0"
                        placeholder="Max/User (0=none)"
                        value={maxOrderPerUser}
                        onChange={(e) => setMaxOrderPerUser(e.target.value)}
                        className="px-3 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white text-xs font-mono outline-none focus:border-indigo-500"
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={loading}
                      className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 font-semibold text-sm text-white cursor-pointer transition"
                    >
                      {!hasOwnerControl ? "Submit for Owner Approval" : "+ Add Product"}
                    </button>
                  </form>

                  <form
                    onSubmit={handleBulkAdd}
                    className="rounded-2xl bg-slate-900/90 border border-slate-800 p-5 space-y-3"
                  >
                    <div className="flex items-center justify-between">
                      <h2 className="text-base font-bold text-white">Batch Import</h2>
                      <div className="flex gap-1.5">
                        <button
                          type="button"
                          onClick={() => setBulkText(CSV_TEMPLATE)}
                          className="px-2.5 py-1 rounded-lg text-xs bg-slate-800 border border-slate-700 text-slate-200 cursor-pointer"
                        >
                          Template
                        </button>
                        <button
                          type="button"
                          onClick={() => setBulkOpen((v) => !v)}
                          className="px-2.5 py-1 rounded-lg text-xs bg-slate-800 border border-slate-700 text-slate-400 cursor-pointer"
                        >
                          {bulkOpen ? "Hide" : "Show"}
                        </button>
                      </div>
                    </div>
                    {bulkOpen && (
                      <>
                        <select
                          value={bulkDefaultCategory}
                          onChange={(e) => setBulkDefaultCategory(e.target.value)}
                          className="w-full px-3 py-2 rounded-xl text-xs bg-slate-950 border border-slate-800 text-white"
                        >
                          <option value="Auto">Auto (Row Category)</option>
                          {allCategoryNames.map((c) => (
                            <option key={c} value={c}>
                              {c}
                            </option>
                          ))}
                          <option value="__OTHER__">+ Others (Custom)</option>
                        </select>
                        {bulkDefaultCategory === "__OTHER__" && (
                          <input
                            type="text"
                            required
                            placeholder="Custom category..."
                            value={bulkCustomCategory}
                            onChange={(e) => setBulkCustomCategory(e.target.value)}
                            className="w-full px-3 py-2 rounded-xl text-xs bg-slate-950 border border-emerald-500/50 text-white"
                          />
                        )}
                        <textarea
                          rows={4}
                          placeholder="Title, Code, Price, Qty, Category"
                          value={bulkText}
                          onChange={(e) => setBulkText(e.target.value)}
                          className="w-full px-3.5 py-2.5 rounded-xl text-xs font-mono bg-slate-950 border border-slate-800 text-slate-200"
                        />
                        <button
                          type="submit"
                          disabled={loading}
                          className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 font-semibold text-sm text-white cursor-pointer"
                        >
                          Import Records
                        </button>
                      </>
                    )}
                  </form>
                </div>
              ) : (
                <div className="lg:col-span-4 lg:sticky lg:top-6 rounded-2xl bg-slate-900/95 border border-emerald-500/40 p-5 space-y-4 shadow-xl">
                  <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                    <div>
                      <h2 className="text-base font-bold text-white">Cart Summary</h2>
                      <p className="text-[11px] text-slate-400">
                        Always visible while browsing &amp; adding items
                      </p>
                    </div>
                    <span className="font-mono text-xs px-2.5 py-1 rounded-lg bg-indigo-600 text-white font-bold">
                      {cart.length} item(s)
                    </span>
                  </div>

                  {cart.length > 0 ? (
                    <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
                      {cart.map((entry) => {
                        const lTot = Number(entry.unitPrice || 0) * Number(entry.qty || 0);
                        return (
                          <div
                            key={entry.itemId}
                            className="p-2.5 rounded-xl bg-slate-950/90 border border-slate-800 flex items-center justify-between gap-2 text-xs"
                          >
                            <div className="min-w-0">
                              <div className="font-semibold text-white truncate">{entry.itemTitle}</div>
                              <div className="text-[11px] font-mono text-slate-400">
                                {entry.qty} × ${Number(entry.unitPrice || 0).toFixed(2)}
                              </div>
                            </div>
                            <div className="flex items-center gap-2 shrink-0">
                              <span className="font-mono font-bold text-emerald-300">${lTot.toFixed(2)}</span>
                              <button
                                type="button"
                                onClick={() => handleRemoveFromCart(entry.itemId)}
                                className="text-[11px] text-rose-400 hover:text-rose-200 cursor-pointer"
                                title="Remove from cart"
                              >
                                ×
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="p-3.5 rounded-xl bg-slate-950/70 border border-slate-800/80 text-xs text-slate-400 text-center">
                      Click <strong>Add to Cart</strong> on any product to build your order.
                    </div>
                  )}

                  <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-between">
                    <div>
                      <div className="text-xs text-slate-400">Cart Total</div>
                      <div className="text-[11px] font-mono text-slate-500">{cartTotalUnits} total unit(s)</div>
                    </div>
                    <span className="text-xl font-extrabold font-mono text-emerald-400">
                      ${cartTotalAmount.toFixed(2)}
                    </span>
                  </div>

                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setShowCartDrawer(true)}
                      className="flex-1 py-2.5 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-500 text-white cursor-pointer transition"
                    >
                      Open Cart &amp; Checkout
                    </button>
                    {cart.length > 0 && (
                      <button
                        type="button"
                        disabled={submittingCart || isCurrentUserRestricted}
                        onClick={handleSubmitCartOrder}
                        className="px-3.5 py-2.5 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 text-white cursor-pointer transition"
                      >
                        Order Now
                      </button>
                    )}
                  </div>
                </div>
              )}

              <div className="lg:col-span-8 rounded-2xl bg-slate-900/90 border border-slate-800 p-6 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-4">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <h2 className="text-lg font-bold text-white">Inventory ({filtered.length})</h2>
                    {canManageInventory && stockFilter === "low" && (
                      <button
                        type="button"
                        onClick={() => setStockFilter("all")}
                        className="px-2.5 py-1 rounded-lg text-xs font-bold bg-amber-500/20 text-amber-200 border border-amber-400/50 cursor-pointer"
                      >
                        Low Stock Only (1–4) × Clear
                      </button>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {canManageInventory && (
                      <button
                        type="button"
                        onClick={handleOrganizeCategories}
                        className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-emerald-600/20 hover:bg-emerald-600 text-emerald-200 hover:text-white border border-emerald-500/35 cursor-pointer"
                      >
                        Auto-Categorize
                      </button>
                    )}
                    <div className="flex rounded-lg bg-slate-950 p-0.5 border border-slate-800 text-xs">
                      <button
                        type="button"
                        onClick={() => setViewMode("grouped")}
                        className={`px-2.5 py-1 rounded-md cursor-pointer ${
                          viewMode === "grouped" ? "bg-indigo-600 text-white" : "text-slate-400"
                        }`}
                      >
                        Grouped
                      </button>
                      <button
                        type="button"
                        onClick={() => setViewMode("list")}
                        className={`px-2.5 py-1 rounded-md cursor-pointer ${
                          viewMode === "list" ? "bg-indigo-600 text-white" : "text-slate-400"
                        }`}
                      >
                        List
                      </button>
                    </div>
                    {canManageInventory && (
                      <select
                        value={stockFilter}
                        onChange={(e) => setStockFilter(e.target.value)}
                        className="px-2.5 py-1.5 rounded-lg text-xs bg-slate-950 border border-slate-800 text-slate-300"
                      >
                        <option value="all">All Stock</option>
                        <option value="low">Low Stock (1–4)</option>
                        <option value="high">Normal (5+)</option>
                        <option value="out">Depleted (0)</option>
                      </select>
                    )}
                    <select
                      value={sortBy}
                      onChange={(e) => setSortBy(e.target.value)}
                      className="px-2.5 py-1.5 rounded-lg text-xs bg-slate-950 border border-slate-800 text-slate-300"
                    >
                      <option value="newest">Newest</option>
                      <option value="price-desc">Price High-&gt;Low</option>
                      <option value="price-asc">Price Low-&gt;High</option>
                      {canManageInventory && <option value="qty-asc">Stock Low-&gt;High</option>}
                    </select>
                    <input
                      type="text"
                      placeholder="Search..."
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      className="w-40 px-3 py-1.5 rounded-lg text-xs bg-slate-950 border border-slate-800 text-white"
                    />
                  </div>
                </div>

                <div className="flex flex-wrap gap-2">
                  {["All", ...allCategoryNames].map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setSelectedCategory(cat)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                        selectedCategory === cat
                          ? "bg-indigo-600 text-white"
                          : "bg-slate-950 text-slate-400 hover:text-white border border-slate-800"
                      }`}
                    >
                      {cat} ({categoryCounts[cat] || 0})
                    </button>
                  ))}
                </div>

                {filtered.length === 0 ? (
                  <div className="text-center py-12 text-slate-400 text-sm">No matching products found.</div>
                ) : viewMode === "grouped" ? (
                  <div className="space-y-4">
                    {groupedByCategory.map(([catName, catItems]) => (
                      <div key={catName} className="rounded-xl border border-slate-800 bg-slate-950/60 p-4 space-y-2.5">
                        <div className="font-bold text-sm text-white border-b border-slate-800 pb-2">
                          {catName} ({catItems.length})
                        </div>
                        {catItems.map((item) => renderGroupedCard(item))}
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="overflow-x-auto rounded-xl border border-slate-800 bg-slate-950/70">
                    <table className="w-full text-left border-collapse text-xs sm:text-sm">
                      <thead>
                        <tr className="border-b border-slate-800 bg-slate-900 text-slate-400 text-xs uppercase">
                          <th className="py-3 px-3.5">Product</th>
                          <th className="py-3 px-3.5">Category</th>
                          <th className="py-3 px-3.5">Price</th>
                          {canManageInventory && <th className="py-3 px-3.5">Stock</th>}
                          <th className="py-3 px-3.5 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800/70">
                        {filtered.map((item) => (
                          <tr key={item._id}>
                            <td className="py-3 px-3.5 font-bold text-white">{item.title}</td>
                            <td className="py-3 px-3.5 text-purple-300">{normalizeCategory(item.category)}</td>
                            <td className="py-3 px-3.5 text-emerald-400 font-mono">${Number(item.price || 0).toFixed(2)}</td>
                            {canManageInventory && (
                              <td className="py-3 px-3.5 text-indigo-300 font-mono">{item.qty}</td>
                            )}
                            <td className="py-3 px-3.5 text-right">{renderItemActionControls(item)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </main>

      <footer className="relative z-10 w-full border-t border-slate-800 py-4 px-6 text-center text-xs text-slate-500">
        Designed and Maintenance by Endale Gebeyehu
      </footer>
    </div>
  );
}
