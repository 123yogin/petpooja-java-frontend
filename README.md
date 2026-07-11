# RestroSuite — Restaurant POS Frontend

React admin and point-of-sale UI for the RestroSuite restaurant platform,
covering the full front-of-house and back-office workflow. Pairs with
[petpooja-java-backend](https://github.com/123yogin/petpooja-java-backend).

## Features

- **Point of sale**: billing, orders, customer ordering, menu with modifiers
- **Kitchen display** with **real-time order updates** (WebSocket / STOMP over SockJS)
- **Inventory & purchase orders**
- **HR**: employees, attendance, payroll, leaves
- **Accounts receivable** and **analytics** dashboards (Recharts)
- **Multi-outlet** support
- Authenticated, role-based routing (`AuthContext`, `ProtectedRoute`, access-denied page)

## Tech stack

- React 18 + Vite
- React Router DOM 6
- Axios (REST) + SockJS/StompJS (real-time)
- Tailwind CSS, Recharts, React Hot Toast
- Dockerfile + nginx config for production serving

## Getting started

```bash
npm install
npm run dev        # http://localhost:5173 (proxying to the RestroSuite backend)
npm run build      # production build
```

Run the production image (static build served by nginx):

```bash
docker build -t restrosuite-web .
docker run -p 8080:80 restrosuite-web
```

## Project structure

```
src/
├─ pages/        Dashboard, Billing, Orders, Menu, Kitchen, Inventory, PurchaseOrders,
│                Customers, Employees, Attendance, Payroll, Leaves, AccountsReceivable,
│                Analytics, Outlets, CustomerOrder, Login, Register, Landing
├─ components/   Layout, Navbar, Sidebar, ModifierSelector, ProtectedRoute
├─ context/      AuthContext
└─ api/          axios.js, socket.js (STOMP)
```
