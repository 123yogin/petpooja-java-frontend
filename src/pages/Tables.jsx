import { useEffect, useState } from "react";
import API from "../api/axios";
import toast from "react-hot-toast";
import Layout from "../components/Layout";

export default function Tables() {
  const [tables, setTables] = useState([]);
  const [outlets, setOutlets] = useState([]);
  const [selectedOutlet, setSelectedOutlet] = useState("");
  const [tableNumber, setTableNumber] = useState("");
  const [capacity, setCapacity] = useState("");
  const [location, setLocation] = useState("");
  const [selectedTable, setSelectedTable] = useState(null);
  const [tableOrders, setTableOrders] = useState([]);
  const [showAddModal, setShowAddModal] = useState(false);
  const [qrCodeModal, setQrCodeModal] = useState(false);
  const [selectedTableQr, setSelectedTableQr] = useState(null);
  const [showMergeModal, setShowMergeModal] = useState(false);
  const [showSplitModal, setShowSplitModal] = useState(false);
  const [selectedTablesForMerge, setSelectedTablesForMerge] = useState([]);
  const [targetTableForMerge, setTargetTableForMerge] = useState("");
  const [sourceTableForSplit, setSourceTableForSplit] = useState("");
  const [targetTableForSplit, setTargetTableForSplit] = useState("");
  const [splitTableOrders, setSplitTableOrders] = useState([]);
  const [selectedOrdersForSplit, setSelectedOrdersForSplit] = useState([]);

  const loadTables = async () => {
    try {
      const res = await API.get("/tables");
      setTables(res.data);
    } catch (err) {
      toast.error("Failed to load tables");
    }
  };

  const loadOutlets = async () => {
    try {
      const res = await API.get("/outlets/active");
      setOutlets(res.data);
      if (res.data.length > 0 && !selectedOutlet) {
        setSelectedOutlet(res.data[0].id); // Auto-select first outlet
      }
    } catch (err) {
      console.log("Outlets not available");
    }
  };

  useEffect(() => {
    loadTables();
    loadOutlets();
  }, []);

  const createTable = async (e) => {
    e.preventDefault();
    try {
      await API.post("/tables", {
        tableNumber,
        occupied: false,
        capacity: capacity ? parseInt(capacity) : null,
        location: location || null,
        outletId: selectedOutlet || null,
      });
      setTableNumber("");
      setCapacity("");
      setLocation("");
      setShowAddModal(false);
      toast.success("Table created!");
      loadTables();
    } catch (err) {
      toast.error("Failed to create table");
    }
  };

  const deleteTable = async (id) => {
    if (!window.confirm("Delete this table?")) return;
    try {
      await API.delete(`/tables/${id}`);
      toast.success("Table deleted!");
      loadTables();
    } catch (err) {
      toast.error("Failed to delete table");
    }
  };

  const toggleOccupied = async (table) => {
    try {
      await API.put(`/tables/${table.id}`, {
        tableNumber: table.tableNumber,
        occupied: !table.occupied,
        capacity: table.capacity,
        location: table.location,
        outletId: table.outlet?.id || null,
      });
      toast.success(`Table ${!table.occupied ? "occupied" : "vacated"}!`);
      loadTables();
    } catch (err) {
      toast.error("Failed to update table");
    }
  };

  const viewTableDetails = async (table) => {
    try {
      const ordersRes = await API.get("/orders");
      const tableOrdersList = ordersRes.data.filter(
        (order) => order.table?.id === table.id
      );
      setTableOrders(tableOrdersList);
      setSelectedTable(table);
    } catch (err) {
      toast.error("Failed to load table details");
    }
  };

  const showQrCode = async (tableId) => {
    try {
      const res = await API.get(`/tables/${tableId}/qr-code`);
      setSelectedTableQr(res.data);
      setQrCodeModal(true);
    } catch (err) {
      toast.error("Failed to load QR code");
      console.error("QR code error:", err);
    }
  };

  const downloadQrCode = async (tableId, tableNumber) => {
    try {
      const res = await API.get(`/tables/${tableId}/qr-code/download`, {
        responseType: 'blob'
      });
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `table-${tableNumber}-qr.png`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      toast.success("QR code downloaded");
    } catch (err) {
      toast.error("Failed to download QR code");
      console.error("Download error:", err);
    }
  };

  const handleMergeTables = async () => {
    if (!targetTableForMerge || selectedTablesForMerge.length === 0) {
      toast.error("Please select target table and at least one source table");
      return;
    }

    try {
      const res = await API.post("/tables/merge", {
        targetTableId: targetTableForMerge,
        sourceTableIds: selectedTablesForMerge,
      });

      if (res.data.success) {
        toast.success(res.data.message);
        setShowMergeModal(false);
        setSelectedTablesForMerge([]);
        setTargetTableForMerge("");
        loadTables();
      } else {
        toast.error(res.data.error || "Failed to merge tables");
      }
    } catch (err) {
      toast.error(err.response?.data?.error || "Failed to merge tables");
    }
  };

  const handleSplitTable = async () => {
    if (!sourceTableForSplit || !targetTableForSplit || selectedOrdersForSplit.length === 0) {
      toast.error("Please select source table, target table, and at least one order");
      return;
    }

    try {
      const res = await API.post("/tables/split", {
        sourceTableId: sourceTableForSplit,
        targetTableId: targetTableForSplit,
        orderIds: selectedOrdersForSplit,
      });

      if (res.data.success) {
        toast.success(res.data.message);
        setShowSplitModal(false);
        setSourceTableForSplit("");
        setTargetTableForSplit("");
        setSelectedOrdersForSplit([]);
        setSplitTableOrders([]);
        loadTables();
      } else {
        toast.error(res.data.error || "Failed to split table");
      }
    } catch (err) {
      toast.error(err.response?.data?.error || "Failed to split table");
    }
  };

  const loadTableOrdersForSplit = async (tableId) => {
    try {
      const res = await API.get(`/tables/${tableId}/orders`);
      setSplitTableOrders(res.data);
    } catch (err) {
      toast.error("Failed to load table orders");
      setSplitTableOrders([]);
    }
  };

  const toggleTableForMerge = (tableId) => {
    if (selectedTablesForMerge.includes(tableId)) {
      setSelectedTablesForMerge(selectedTablesForMerge.filter(id => id !== tableId));
    } else {
      setSelectedTablesForMerge([...selectedTablesForMerge, tableId]);
    }
  };

  const toggleOrderForSplit = (orderId) => {
    if (selectedOrdersForSplit.includes(orderId)) {
      setSelectedOrdersForSplit(selectedOrdersForSplit.filter(id => id !== orderId));
    } else {
      setSelectedOrdersForSplit([...selectedOrdersForSplit, orderId]);
    }
  };

  return (
    <Layout>
      <div className="space-y-8">
        <div>
          <h1 className="text-2xl font-semibold text-gray-900 mb-1">Table Management</h1>
          <p className="text-sm text-gray-500">Manage restaurant tables and their status</p>
        </div>

        <div className="flex justify-end gap-2 flex-wrap">
          <button 
            onClick={() => setShowMergeModal(true)} 
            className="px-4 py-2.5 bg-white hover:bg-gray-50 text-gray-900 border border-gray-300 rounded-lg font-medium transition-colors shadow-sm"
          >
            Merge Tables
          </button>
          <button 
            onClick={() => setShowSplitModal(true)} 
            className="px-4 py-2.5 bg-white hover:bg-gray-50 text-gray-900 border border-gray-300 rounded-lg font-medium transition-colors shadow-sm"
          >
            Split Table
          </button>
          <button onClick={() => setShowAddModal(true)} className="btn-primary">
            + Add New Table
          </button>
        </div>

        <div className="card">
          <h2 className="text-lg font-medium text-gray-900 mb-4">Tables ({tables.length})</h2>
          {tables.length === 0 ? (
            <p className="text-gray-500 text-center py-12 text-sm">No tables yet. Add some above!</p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {tables.map((t) => (
                <div
                  key={t.id}
                  className={`card transition-all hover:shadow-md ${
                    t.occupied
                      ? "border-gray-300"
                      : "border-gray-200"
                  }`}
                >
                  <div className="flex items-center justify-between mb-4">
                    <div>
                      <h3 className="text-xl font-semibold text-gray-900">{t.tableNumber}</h3>
                      {t.capacity && (
                        <p className="text-xs text-gray-500 mt-1">Capacity: {t.capacity} seats</p>
                      )}
                      {t.location && (
                        <p className="text-xs text-gray-500">{t.location}</p>
                      )}
                    </div>
                    <span
                      className={`badge ${
                        t.occupied
                          ? "bg-gray-200 text-gray-900"
                          : "bg-gray-100 text-gray-800"
                      }`}
                    >
                      {t.occupied ? "Occupied" : "Available"}
                    </span>
                  </div>
                  <div className="flex gap-2 flex-wrap">
                    <button
                      onClick={() => viewTableDetails(t)}
                      className="flex-1 btn-primary text-sm py-2"
                    >
                      View Details
                    </button>
                    <button
                      onClick={() => toggleOccupied(t)}
                      className="px-3 py-2 bg-white hover:bg-gray-50 border border-gray-300 text-gray-700 hover:text-gray-900 rounded-lg text-sm font-medium transition-colors"
                    >
                      {t.occupied ? "Vacate" : "Occupy"}
                    </button>
                    <button
                      onClick={() => deleteTable(t.id)}
                      className="px-3 py-2 bg-white hover:bg-gray-50 border border-gray-300 text-gray-700 hover:text-gray-900 rounded-lg text-sm font-medium transition-colors"
                    >
                      Delete
                    </button>
                    <button
                      onClick={() => showQrCode(t.id)}
                      className="px-3 py-2 bg-black text-white hover:bg-gray-900 rounded-lg text-sm font-medium transition-colors"
                    >
                      QR Code
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Table Details Modal */}
        {selectedTable && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto">
              <div className="p-6">
                <div className="flex items-center justify-between mb-6">
                  <h2 className="text-xl font-semibold text-gray-900">
                    Table {selectedTable.tableNumber} Details
                  </h2>
                  <button
                    onClick={() => {
                      setSelectedTable(null);
                      setTableOrders([]);
                    }}
                    className="text-gray-400 hover:text-gray-600"
                  >
                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                </div>

                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <p className="text-sm text-gray-500 mb-1">Table Number</p>
                      <p className="text-lg font-semibold text-gray-900">{selectedTable.tableNumber}</p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-500 mb-1">Status</p>
                      <span
                        className={`badge ${
                          selectedTable.occupied
                            ? "bg-gray-200 text-gray-900"
                            : "bg-gray-100 text-gray-800"
                        }`}
                      >
                        {selectedTable.occupied ? "Occupied" : "Available"}
                      </span>
                    </div>
                    {selectedTable.capacity && (
                      <div>
                        <p className="text-sm text-gray-500 mb-1">Capacity</p>
                        <p className="text-base font-medium text-gray-900">{selectedTable.capacity} seats</p>
                      </div>
                    )}
                    {selectedTable.location && (
                      <div>
                        <p className="text-sm text-gray-500 mb-1">Location</p>
                        <p className="text-base font-medium text-gray-900">{selectedTable.location}</p>
                      </div>
                    )}
                  </div>

                  <div>
                    <h3 className="text-base font-medium text-gray-900 mb-3">
                      Orders ({tableOrders.length})
                    </h3>
                    {tableOrders.length === 0 ? (
                      <p className="text-gray-500 text-sm">No orders for this table</p>
                    ) : (
                      <div className="space-y-2">
                        {tableOrders.map((order) => (
                          <div
                            key={order.id}
                            className="p-3 bg-gray-50 rounded-lg border border-gray-100"
                          >
                            <div className="flex justify-between items-start">
                              <div>
                                <p className="text-sm font-medium text-gray-900">
                                  Order {order.id.substring(0, 8)}...
                                </p>
                                <p className="text-xs text-gray-500 mt-1">
                                  {order.createdAt
                                    ? new Date(order.createdAt).toLocaleString()
                                    : ""}
                                </p>
                                <p className="text-xs text-gray-600 mt-1">
                                  Status:{" "}
                                  <span className="font-medium">{order.status}</span>
                                </p>
                              </div>
                              <div className="text-right">
                                <p className="text-sm font-semibold text-gray-900">
                                  ₹{order.totalAmount?.toFixed(2) || "0.00"}
                                </p>
                                {order.items && order.items.length > 0 && (
                                  <p className="text-xs text-gray-500 mt-1">
                                    {order.items.length} item{order.items.length > 1 ? "s" : ""}
                                  </p>
                                )}
                              </div>
                            </div>
                            {order.items && order.items.length > 0 && (
                              <div className="mt-2 pt-2 border-t border-gray-200">
                                <p className="text-xs font-medium text-gray-700 mb-1">Items:</p>
                                <ul className="space-y-1">
                                  {order.items.map((item, idx) => (
                                    <li key={idx} className="text-xs text-gray-600">
                                      {item.menuItem?.name || "Unknown"} × {item.quantity}
                                    </li>
                                  ))}
                                </ul>
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* QR Code Modal */}
        {qrCodeModal && selectedTableQr && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
            <div className="bg-white p-6 rounded-lg max-w-md w-full">
              <h3 className="text-xl font-bold mb-4">QR Code - Table {selectedTableQr.tableNumber}</h3>
              <div className="text-center mb-4">
                <img src={selectedTableQr.qrCodeImage} alt="QR Code" className="mx-auto border-2 border-gray-200 rounded" />
              </div>
              <p className="text-sm text-gray-600 mb-4 text-center break-all">{selectedTableQr.qrCodeUrl}</p>
              <div className="flex gap-2">
                <button
                  onClick={() => downloadQrCode(selectedTableQr.tableId, selectedTableQr.tableNumber)}
                  className="flex-1 btn-primary py-2.5"
                >
                  Download
                </button>
                <button
                  onClick={() => {
                    setQrCodeModal(false);
                    setSelectedTableQr(null);
                  }}
                  className="flex-1 px-4 py-2.5 bg-white hover:bg-gray-50 text-gray-700 border border-gray-300 rounded-lg hover:border-gray-400 font-medium transition-colors"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Add Table Modal */}
        {showAddModal && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto">
              <div className="p-6">
                <div className="flex items-center justify-between mb-6">
                  <h2 className="text-xl font-semibold text-gray-900">Add New Table</h2>
                  <button
                    onClick={() => {
                      setShowAddModal(false);
                      setTableNumber("");
                      setCapacity("");
                      setLocation("");
                    }}
                    className="text-gray-400 hover:text-gray-600"
                  >
                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                </div>
                <form onSubmit={createTable} className="space-y-4">
                  {outlets.length > 0 && (
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Select Outlet</label>
                      <select
                        className="input-field"
                        value={selectedOutlet}
                        onChange={(e) => setSelectedOutlet(e.target.value)}
                      >
                        {outlets.map((outlet) => (
                          <option key={outlet.id} value={outlet.id}>
                            {outlet.name} ({outlet.code})
                          </option>
                        ))}
                      </select>
                    </div>
                  )}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <input
                      placeholder="Table Number (e.g., T1)"
                      className="input-field"
                      value={tableNumber}
                      onChange={(e) => setTableNumber(e.target.value)}
                      required
                    />
                    <input
                      type="number"
                      placeholder="Capacity (optional)"
                      className="input-field"
                      value={capacity}
                      onChange={(e) => setCapacity(e.target.value)}
                      min="1"
                    />
                    <input
                      placeholder="Location (e.g., Floor 1)"
                      className="input-field md:col-span-2"
                      value={location}
                      onChange={(e) => setLocation(e.target.value)}
                    />
                  </div>
                  <div className="flex gap-2 pt-4">
                    <button type="submit" className="btn-primary flex-1">
                      Add Table
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setShowAddModal(false);
                        setTableNumber("");
                        setCapacity("");
                        setLocation("");
                      }}
                      className="px-4 py-2.5 bg-white hover:bg-gray-50 text-gray-700 border border-gray-300 rounded-lg hover:border-gray-400 font-medium transition-colors"
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              </div>
            </div>
          </div>
        )}

        {/* Merge Tables Modal */}
        {showMergeModal && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-lg max-w-3xl w-full max-h-[90vh] overflow-y-auto">
              <div className="p-6">
                <div className="flex items-center justify-between mb-6">
                  <h2 className="text-xl font-semibold text-gray-900">Merge Tables</h2>
                  <button
                    onClick={() => {
                      setShowMergeModal(false);
                      setSelectedTablesForMerge([]);
                      setTargetTableForMerge("");
                    }}
                    className="text-gray-400 hover:text-gray-600"
                  >
                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                </div>

                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Select Target Table (where orders will be merged)
                    </label>
                    <select
                      className="input-field"
                      value={targetTableForMerge}
                      onChange={(e) => setTargetTableForMerge(e.target.value)}
                    >
                      <option value="">Select target table...</option>
                      {tables.map((table) => (
                        <option key={table.id} value={table.id}>
                          {table.tableNumber} {table.occupied ? "(Occupied)" : "(Available)"}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Select Source Tables (orders from these will be moved)
                    </label>
                    <div className="grid grid-cols-2 md:grid-cols-3 gap-2 max-h-64 overflow-y-auto p-2 border border-gray-200 rounded-lg bg-gray-50">
                      {tables
                        .filter((table) => table.id !== targetTableForMerge)
                        .map((table) => (
                          <label
                            key={table.id}
                            className={`flex items-center p-3 rounded-lg border cursor-pointer transition-colors ${
                              selectedTablesForMerge.includes(table.id)
                                ? "bg-gray-900 border-gray-900 text-white"
                                : "bg-white border-gray-300 hover:border-gray-400"
                            }`}
                          >
                            <input
                              type="checkbox"
                              checked={selectedTablesForMerge.includes(table.id)}
                              onChange={() => toggleTableForMerge(table.id)}
                              className="mr-2"
                            />
                            <div>
                              <span className={`font-medium ${selectedTablesForMerge.includes(table.id) ? "text-white" : "text-gray-900"}`}>
                                {table.tableNumber}
                              </span>
                              {table.occupied && (
                                <span className={`ml-2 text-xs ${selectedTablesForMerge.includes(table.id) ? "text-gray-300" : "text-gray-500"}`}>
                                  (Occupied)
                                </span>
                              )}
                            </div>
                          </label>
                        ))}
                    </div>
                    {tables.filter((table) => table.id !== targetTableForMerge).length === 0 && (
                      <p className="text-sm text-gray-500 mt-2">No other tables available</p>
                    )}
                  </div>

                  <div className="flex gap-2 pt-4">
                    <button
                      onClick={handleMergeTables}
                      className="btn-primary flex-1"
                      disabled={!targetTableForMerge || selectedTablesForMerge.length === 0}
                    >
                      Merge Tables
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setShowMergeModal(false);
                        setSelectedTablesForMerge([]);
                        setTargetTableForMerge("");
                      }}
                      className="px-4 py-2.5 bg-white hover:bg-gray-50 text-gray-700 border border-gray-300 rounded-lg hover:border-gray-400 font-medium transition-colors"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Split Table Modal */}
        {showSplitModal && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-lg max-w-4xl w-full max-h-[90vh] overflow-y-auto">
              <div className="p-6">
                <div className="flex items-center justify-between mb-6">
                  <h2 className="text-xl font-semibold text-gray-900">Split Table</h2>
                  <button
                    onClick={() => {
                      setShowSplitModal(false);
                      setSourceTableForSplit("");
                      setTargetTableForSplit("");
                      setSelectedOrdersForSplit([]);
                      setSplitTableOrders([]);
                    }}
                    className="text-gray-400 hover:text-gray-600"
                  >
                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                </div>

                <div className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Source Table (select orders from)
                      </label>
                      <select
                        className="input-field"
                        value={sourceTableForSplit}
                        onChange={async (e) => {
                          setSourceTableForSplit(e.target.value);
                          setSelectedOrdersForSplit([]);
                          if (e.target.value) {
                            await loadTableOrdersForSplit(e.target.value);
                          } else {
                            setSplitTableOrders([]);
                          }
                        }}
                      >
                        <option value="">Select source table...</option>
                        {tables
                          .filter((table) => table.occupied)
                          .map((table) => (
                            <option key={table.id} value={table.id}>
                              {table.tableNumber}
                            </option>
                          ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Target Table (move orders to)
                      </label>
                      <select
                        className="input-field"
                        value={targetTableForSplit}
                        onChange={(e) => setTargetTableForSplit(e.target.value)}
                      >
                        <option value="">Select target table...</option>
                        {tables
                          .filter((table) => table.id !== sourceTableForSplit)
                          .map((table) => (
                            <option key={table.id} value={table.id}>
                              {table.tableNumber} {table.occupied ? "(Occupied)" : "(Available)"}
                            </option>
                          ))}
                      </select>
                    </div>
                  </div>

                  {sourceTableForSplit && splitTableOrders.length > 0 && (
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Select Orders to Move ({selectedOrdersForSplit.length} selected)
                      </label>
                      <div className="max-h-64 overflow-y-auto border border-gray-200 rounded-lg p-2 bg-gray-50">
                        {splitTableOrders.map((order) => (
                          <label
                            key={order.id}
                            className={`flex items-start p-3 rounded-lg border mb-2 cursor-pointer transition-colors ${
                              selectedOrdersForSplit.includes(order.id)
                                ? "bg-gray-900 border-gray-900 text-white"
                                : "bg-white border-gray-300 hover:border-gray-400"
                            }`}
                          >
                            <input
                              type="checkbox"
                              checked={selectedOrdersForSplit.includes(order.id)}
                              onChange={() => toggleOrderForSplit(order.id)}
                              className="mt-1 mr-3"
                            />
                            <div className="flex-1">
                              <div className="flex justify-between items-start">
                                <div>
                                  <p className={`font-medium ${selectedOrdersForSplit.includes(order.id) ? "text-white" : "text-gray-900"}`}>
                                    Order {order.id.substring(0, 8)}...
                                  </p>
                                  <p className={`text-xs mt-1 ${selectedOrdersForSplit.includes(order.id) ? "text-gray-300" : "text-gray-500"}`}>
                                    Status: <span className="font-medium">{order.status}</span>
                                  </p>
                                  <p className={`text-xs ${selectedOrdersForSplit.includes(order.id) ? "text-gray-300" : "text-gray-500"}`}>
                                    {order.createdAt
                                      ? new Date(order.createdAt).toLocaleString()
                                      : ""}
                                  </p>
                                  {order.items && order.items.length > 0 && (
                                    <p className={`text-xs mt-1 ${selectedOrdersForSplit.includes(order.id) ? "text-gray-300" : "text-gray-600"}`}>
                                      {order.items.length} item{order.items.length > 1 ? "s" : ""}
                                    </p>
                                  )}
                                </div>
                                <div className="text-right">
                                  <p className={`text-sm font-semibold ${selectedOrdersForSplit.includes(order.id) ? "text-white" : "text-gray-900"}`}>
                                    ₹{order.totalAmount?.toFixed(2) || "0.00"}
                                  </p>
                                </div>
                              </div>
                            </div>
                          </label>
                        ))}
                      </div>
                    </div>
                  )}

                  {sourceTableForSplit && splitTableOrders.length === 0 && (
                    <div className="p-4 bg-gray-50 rounded-lg border border-gray-200">
                      <p className="text-sm text-gray-500 text-center">
                        No active orders found for this table
                      </p>
                    </div>
                  )}

                  <div className="flex gap-2 pt-4">
                    <button
                      onClick={handleSplitTable}
                      className="btn-primary flex-1"
                      disabled={
                        !sourceTableForSplit ||
                        !targetTableForSplit ||
                        selectedOrdersForSplit.length === 0
                      }
                    >
                      Split Table
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setShowSplitModal(false);
                        setSourceTableForSplit("");
                        setTargetTableForSplit("");
                        setSelectedOrdersForSplit([]);
                        setSplitTableOrders([]);
                      }}
                      className="px-4 py-2.5 bg-white hover:bg-gray-50 text-gray-700 border border-gray-300 rounded-lg hover:border-gray-400 font-medium transition-colors"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </Layout>
  );
}

