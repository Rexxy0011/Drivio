import React, { useEffect, useMemo, useState } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";

const isDemoReadOnlyError = (err) =>
  err?.response?.status === 403 &&
  err?.response?.data?.code === "DEMO_READ_ONLY";

const useAdminAxios = () => {
  const navigate = useNavigate();
  return useMemo(() => {
    const token = localStorage.getItem("adminToken");
    const instance = axios.create({
      baseURL: import.meta.env.VITE_BASE_URL,
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
    instance.interceptors.response.use(
      (r) => r,
      (err) => {
        if (isDemoReadOnlyError(err)) {
          return Promise.reject(err);
        }
        if (err.response?.status === 401 || err.response?.status === 403) {
          localStorage.removeItem("adminToken");
          navigate("/admin/login");
        }
        return Promise.reject(err);
      }
    );
    return instance;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
};

const formatDate = (value) => {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
};

const statusPillClass = (status) => {
  switch (status) {
    case "confirmed":
      return "bg-emerald-50 text-emerald-700 border-emerald-200";
    case "pending":
    case "pending_payment":
      return "bg-amber-50 text-amber-700 border-amber-200";
    case "cancelled":
    case "refunded":
      return "bg-red-50 text-red-700 border-red-200";
    default:
      return "bg-gray-100 text-gray-600 border-gray-200";
  }
};

const Admin = () => {
  const navigate = useNavigate();
  const adminAxios = useAdminAxios();
  const currency = import.meta.env.VITE_CURRENCY || "$";

  const [admin, setAdmin] = useState(null);
  const [overview, setOverview] = useState(null);
  const [pendingCars, setPendingCars] = useState([]);
  const [allCars, setAllCars] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [activeTab, setActiveTab] = useState("pending");
  const [loading, setLoading] = useState(false);
  const [rejecting, setRejecting] = useState(null);
  const [reason, setReason] = useState("");
  const [actioning, setActioning] = useState(null);

  const isDemo = Boolean(admin?.isDemo);

  useEffect(() => {
    if (!localStorage.getItem("adminToken")) {
      navigate("/admin/login");
    }
  }, [navigate]);

  const handleActionError = (err) => {
    if (isDemoReadOnlyError(err)) {
      toast(
        err.response?.data?.message ||
          "Demo Admin mode is read-only. Changes are disabled.",
        { icon: "🔒" }
      );
      return;
    }
    if (err.response?.status !== 401 && err.response?.status !== 403) {
      toast.error(err.response?.data?.message || err.message);
    }
  };

  const fetchDashboard = async () => {
    setLoading(true);
    try {
      const [meRes, overviewRes, pendingRes, carsRes, bookingsRes] =
        await Promise.all([
          adminAxios.get("/api/admin/me"),
          adminAxios.get("/api/admin/overview"),
          adminAxios.get("/api/admin/pending-cars"),
          adminAxios.get("/api/admin/cars"),
          adminAxios.get("/api/admin/bookings"),
        ]);

      if (meRes.data.success) setAdmin(meRes.data.admin);
      if (overviewRes.data.success) setOverview(overviewRes.data.overview);
      if (pendingRes.data.success) setPendingCars(pendingRes.data.cars);
      else toast.error(pendingRes.data.message);
      if (carsRes.data.success) setAllCars(carsRes.data.cars);
      if (bookingsRes.data.success) setBookings(bookingsRes.data.bookings);
    } catch (err) {
      handleActionError(err);
    } finally {
      setLoading(false);
    }
  };

  const approve = async (carId) => {
    setActioning(carId);
    try {
      const { data } = await adminAxios.post("/api/admin/approve-car", {
        carId,
      });
      if (data.success) {
        toast.success(data.message);
        fetchDashboard();
      } else {
        toast.error(data.message);
      }
    } catch (err) {
      handleActionError(err);
    } finally {
      setActioning(null);
    }
  };

  const reject = async (carId) => {
    if (!reason.trim()) return toast.error("Reason required");
    setActioning(carId);
    try {
      const { data } = await adminAxios.post("/api/admin/reject-car", {
        carId,
        reason,
      });
      if (data.success) {
        toast.success(data.message);
        setRejecting(null);
        setReason("");
        fetchDashboard();
      } else {
        toast.error(data.message);
      }
    } catch (err) {
      handleActionError(err);
    } finally {
      setActioning(null);
    }
  };

  const signOut = async () => {
    try {
      await adminAxios.post("/api/admin/logout");
    } catch {
      // Clear local session regardless of network outcome
    } finally {
      localStorage.removeItem("adminToken");
      navigate("/admin/login");
    }
  };

  useEffect(() => {
    if (localStorage.getItem("adminToken")) {
      fetchDashboard();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="min-h-screen bg-light">
      <header className="bg-white border-b border-borderColor px-6 md:px-10 py-4 flex items-center justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-wider text-gray-400">
            Drivio
          </p>
          <div className="flex items-center gap-2.5 mt-0.5">
            <h1 className="text-lg font-semibold text-gray-800">
              Admin Portal
            </h1>
            {isDemo && (
              <span className="inline-flex items-center rounded-full bg-amber-50 border border-amber-200 px-2.5 py-0.5 text-xs font-medium text-amber-800">
                Read-Only Demo
              </span>
            )}
          </div>
        </div>
        <div className="flex items-center gap-3">
          {admin?.email && (
            <span className="hidden sm:inline text-xs text-gray-500">
              {admin.email}
            </span>
          )}
          <button
            onClick={signOut}
            className="text-sm border border-borderColor px-3 py-1.5 rounded-md hover:border-primary cursor-pointer"
          >
            Sign out
          </button>
        </div>
      </header>

      {isDemo && (
        <div
          role="status"
          className="bg-amber-50 border-b border-amber-200 px-6 md:px-10 py-2.5 text-xs sm:text-sm text-amber-900"
        >
          <div className="max-w-5xl mx-auto flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-amber-500 shrink-0" />
            <p>
              Demo Admin Mode (Read-Only) — Explore all dashboards and data
              freely. Edits, uploads, and deletions are disabled.
            </p>
          </div>
        </div>
      )}

      <div className="px-6 md:px-10 py-8 max-w-5xl mx-auto space-y-6">
        {/* Platform overview stats */}
        {overview && (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="rounded-xl border border-borderColor bg-white p-4">
              <p className="text-xs uppercase tracking-wider text-gray-400">
                Pending review
              </p>
              <p className="text-2xl font-semibold text-gray-800 mt-1">
                {overview.pendingCars}
              </p>
            </div>
            <div className="rounded-xl border border-borderColor bg-white p-4">
              <p className="text-xs uppercase tracking-wider text-gray-400">
                Approved listings
              </p>
              <p className="text-2xl font-semibold text-gray-800 mt-1">
                {overview.approvedCars}
                <span className="text-xs font-normal text-gray-400 ml-1">
                  / {overview.totalCars}
                </span>
              </p>
            </div>
            <div className="rounded-xl border border-borderColor bg-white p-4">
              <p className="text-xs uppercase tracking-wider text-gray-400">
                Total bookings
              </p>
              <p className="text-2xl font-semibold text-gray-800 mt-1">
                {overview.totalBookings}
              </p>
            </div>
            <div className="rounded-xl border border-borderColor bg-white p-4">
              <p className="text-xs uppercase tracking-wider text-gray-400">
                Confirmed volume
              </p>
              <p className="text-2xl font-semibold text-gray-800 mt-1">
                {currency}
                {overview.confirmedRevenue.toLocaleString()}
              </p>
            </div>
          </div>
        )}

        {/* Section tabs */}
        <div className="flex flex-wrap items-center gap-2 border-b border-borderColor pb-3">
          {[
            { id: "pending", label: "Pending listings", count: pendingCars.length },
            { id: "cars", label: "All listings", count: allCars.length },
            { id: "bookings", label: "Recent bookings", count: bookings.length },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`px-3.5 py-1.5 rounded-lg text-sm font-medium transition cursor-pointer flex items-center gap-2 ${
                activeTab === tab.id
                  ? "bg-primary text-white"
                  : "bg-white text-gray-600 border border-borderColor hover:border-primary"
              }`}
            >
              <span>{tab.label}</span>
              <span
                className={`text-xs px-1.5 py-0.5 rounded-full ${
                  activeTab === tab.id
                    ? "bg-white/20 text-white"
                    : "bg-light text-gray-600"
                }`}
              >
                {tab.count}
              </span>
            </button>
          ))}
        </div>

        {loading && <p className="text-gray-500">Loading...</p>}

        {/* Pending listings verification queue */}
        {!loading && activeTab === "pending" && (
          <div className="space-y-6">
            {pendingCars.length === 0 && (
              <p className="text-gray-500">Nothing pending. Clean slate.</p>
            )}

            {pendingCars.map((car) => (
              <div
                key={car._id}
                className="rounded-xl border border-borderColor bg-white p-5 flex flex-col lg:flex-row gap-6"
              >
                <div className="w-full lg:w-60 shrink-0 flex flex-col gap-2">
                  <img
                    src={car.image}
                    alt={`${car.brand} ${car.model}`}
                    className="w-full h-44 object-cover rounded-lg"
                  />
                  {car.gallery?.length > 0 && (
                    <div className="grid grid-cols-4 gap-1.5">
                      {car.gallery.map((src, idx) => (
                        <a
                          key={idx}
                          href={src}
                          target="_blank"
                          rel="noreferrer"
                          className="block rounded overflow-hidden border border-borderColor/60"
                        >
                          <img
                            src={src}
                            alt=""
                            className="w-full h-11 object-cover hover:opacity-80 transition"
                          />
                        </a>
                      ))}
                    </div>
                  )}
                </div>

                <div className="flex-1 flex flex-col gap-3">
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="text-lg font-semibold text-gray-800">
                        {car.brand} {car.model} · {car.year}
                      </h3>
                      {car.isDemo && (
                        <span className="text-[11px] px-2 py-0.5 rounded-full bg-blue-50 text-primary border border-blue-200">
                          Demo Listing
                        </span>
                      )}
                    </div>
                    <p className="text-sm text-gray-500">
                      {car.category} · {car.seating_capacity} seats ·{" "}
                      {car.transmission} · {car.fuel_type}
                    </p>
                    <p className="text-sm text-gray-500 mt-1">
                      {car.location}
                      {car.country ? `, ${car.country}` : ""} · {currency}
                      {car.pricePerDay?.toLocaleString()}/day
                    </p>
                  </div>

                  <p className="text-sm text-gray-600">{car.description}</p>

                  <div className="text-xs text-gray-500">
                    Submitted by{" "}
                    <span className="text-gray-700">{car.owner?.name}</span> (
                    {car.owner?.email})
                  </div>

                  <div className="flex flex-wrap gap-4 text-sm mt-1">
                    {car.documents?.registration && (
                      <a
                        href={car.documents.registration}
                        target="_blank"
                        rel="noreferrer"
                        className="text-primary underline"
                      >
                        View registration
                      </a>
                    )}
                    {car.documents?.insurance && (
                      <a
                        href={car.documents.insurance}
                        target="_blank"
                        rel="noreferrer"
                        className="text-primary underline"
                      >
                        View insurance
                      </a>
                    )}
                  </div>

                  {rejecting === car._id ? (
                    <div className="flex flex-col gap-2 mt-2">
                      <textarea
                        rows={2}
                        value={reason}
                        onChange={(e) => setReason(e.target.value)}
                        placeholder="Why is this listing being rejected?"
                        className="border border-borderColor rounded-lg px-3 py-2 text-sm outline-none focus:border-primary"
                      />
                      <div className="flex gap-2">
                        <button
                          disabled={actioning === car._id}
                          onClick={() => reject(car._id)}
                          className="px-4 py-2 bg-red-500 text-white rounded-md text-sm disabled:opacity-50 cursor-pointer"
                        >
                          Confirm reject
                        </button>
                        <button
                          onClick={() => {
                            setRejecting(null);
                            setReason("");
                          }}
                          className="px-4 py-2 border border-borderColor rounded-md text-sm cursor-pointer"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex gap-2 mt-2">
                      <button
                        disabled={actioning === car._id}
                        onClick={() => approve(car._id)}
                        className="px-4 py-2 bg-primary text-white rounded-md text-sm disabled:opacity-50 cursor-pointer"
                      >
                        Approve
                      </button>
                      <button
                        onClick={() => setRejecting(car._id)}
                        className="px-4 py-2 border border-red-300 text-red-500 rounded-md text-sm cursor-pointer"
                      >
                        Reject
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* All listings table */}
        {!loading && activeTab === "cars" && (
          <div className="rounded-xl border border-borderColor bg-white overflow-x-auto">
            {allCars.length === 0 ? (
              <p className="p-6 text-sm text-gray-500">No vehicles found.</p>
            ) : (
              <table className="w-full text-left text-sm">
                <thead className="border-b border-borderColor bg-light/60 text-xs uppercase text-gray-500">
                  <tr>
                    <th className="py-3 px-4">Vehicle</th>
                    <th className="py-3 px-4">Location</th>
                    <th className="py-3 px-4">Rate</th>
                    <th className="py-3 px-4">Owner</th>
                    <th className="py-3 px-4">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-borderColor/60">
                  {allCars.map((car) => {
                    const statusLabel = car.rejectionReason
                      ? "Rejected"
                      : car.isApproved
                        ? car.isAvailable
                          ? "Live"
                          : "Paused"
                        : "Pending";
                    const badgeClass = car.rejectionReason
                      ? "bg-red-50 text-red-700 border-red-200"
                      : car.isApproved
                        ? car.isAvailable
                          ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                          : "bg-gray-100 text-gray-600 border-gray-200"
                        : "bg-amber-50 text-amber-700 border-amber-200";

                    return (
                      <tr key={car._id} className="hover:bg-light/30">
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-3">
                            <img
                              src={car.image}
                              alt=""
                              className="h-10 w-14 rounded object-cover shrink-0 bg-light"
                            />
                            <div>
                              <p className="font-medium text-gray-800">
                                {car.brand} {car.model}
                              </p>
                              <p className="text-xs text-gray-400">
                                {car.year} · {car.category}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="py-3 px-4 text-gray-600">
                          {car.location}
                          {car.country ? `, ${car.country}` : ""}
                        </td>
                        <td className="py-3 px-4 text-gray-700 font-medium">
                          {currency}
                          {car.pricePerDay?.toLocaleString()}/day
                        </td>
                        <td className="py-3 px-4 text-gray-600">
                          <p>{car.owner?.name || "—"}</p>
                          <p className="text-xs text-gray-400">
                            {car.owner?.email || ""}
                          </p>
                        </td>
                        <td className="py-3 px-4">
                          <span
                            className={`inline-block text-xs px-2.5 py-0.5 rounded-full border ${badgeClass}`}
                          >
                            {statusLabel}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
        )}

        {/* Recent bookings table */}
        {!loading && activeTab === "bookings" && (
          <div className="rounded-xl border border-borderColor bg-white overflow-x-auto">
            {bookings.length === 0 ? (
              <p className="p-6 text-sm text-gray-500">No bookings yet.</p>
            ) : (
              <table className="w-full text-left text-sm">
                <thead className="border-b border-borderColor bg-light/60 text-xs uppercase text-gray-500">
                  <tr>
                    <th className="py-3 px-4">Vehicle</th>
                    <th className="py-3 px-4">Renter</th>
                    <th className="py-3 px-4">Dates</th>
                    <th className="py-3 px-4">Total</th>
                    <th className="py-3 px-4">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-borderColor/60">
                  {bookings.map((booking) => (
                    <tr key={booking._id} className="hover:bg-light/30">
                      <td className="py-3 px-4 font-medium text-gray-800">
                        {booking.car
                          ? `${booking.car.brand} ${booking.car.model}`
                          : "Listing removed"}
                      </td>
                      <td className="py-3 px-4 text-gray-600">
                        <p>{booking.user?.name || "—"}</p>
                        <p className="text-xs text-gray-400">
                          {booking.user?.email || ""}
                        </p>
                      </td>
                      <td className="py-3 px-4 text-gray-600 text-xs">
                        {formatDate(booking.pickupDate)} →{" "}
                        {formatDate(booking.returnDate)}
                      </td>
                      <td className="py-3 px-4 font-medium text-gray-800">
                        {currency}
                        {booking.price?.toLocaleString()}
                      </td>
                      <td className="py-3 px-4">
                        <span
                          className={`inline-block text-xs px-2.5 py-0.5 rounded-full border capitalize ${statusPillClass(
                            booking.status
                          )}`}
                        >
                          {booking.status?.replace("_", " ")}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default Admin;
