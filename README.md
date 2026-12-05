# Abian Store — Full-Stack Inventory, Order & Sales Management System

A full-stack e-commerce and inventory management platform built with **Node.js**, **Express**, **MongoDB/Mongoose**, and **Next.js (React)**.

## Key Features

- **Role-Based Dashboards (User, Admin, Owner):**
  - **User Dashboard:** Clean inventory browsing with a non-overlapping side-by-side **Cart Summary** sidebar. Out-of-stock items show "This order is low — restocking soon" with disabled cart actions and hide raw stock numbers.
  - **Order Placement & Adjustments:** Confirmation feedback on order placement and clear adjustment guidance when stock is low or insufficient.
  - **Admin Workflow:** Processes customer orders, sends receipts upon approval, triggers stock adjustment notices when stock is insufficient, and submits products for **Owner** approval.
  - **Owner Controls:** Approves or declines pending product requests, generates receipts, and reviews the **Detailed Admin Daily Sales & Order Report**.
- **Category-Aware Incremental Item Codes:** Automatically generates sequential codes (such as ACC-0001, ELC-0002) when a custom code is not specified.

## Tech Stack

- **Frontend:** Next.js (React), Tailwind CSS
- **Backend:** Node.js, Express.js, Mongoose (MongoDB)

## Running Locally

### Backend
cd backend
node server.js

### Frontend
cd frontend
npm run dev

Open http://localhost:3000 in your browser (Ctrl + Shift + R for hard refresh).

---
Designed and Maintenance by Endale Gebeyehu
