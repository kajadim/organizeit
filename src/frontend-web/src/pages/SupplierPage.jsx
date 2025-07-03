import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import api from "../api";
import "./SupplierPage.css";
import logo from "../photos/logo.png";

export default function SupplierPage() {
  const { id } = useParams();
  const [supplier, setSupplier] = useState(null);
  const [reservedResources, setReservedResources] = useState([]);
  const [unreservedResources, setUnreservedResources] = useState([]);
  const [activeTab, setActiveTab] = useState("reserved");
  const [search, setSearch] = useState("");
  const [locationFilter, setLocationFilter] = useState("All locations");
  const [dateFilter, setDateFilter] = useState("");
  const [showModal, setShowModal] = useState(false);

  // Polja forme za novi resurs
  const [newResourceType, setNewResourceType] = useState("");
  const [newSupplier, setNewSupplier] = useState("");
  const [newAmount, setNewAmount] = useState("");
  const [newLocation, setNewLocation] = useState("");
  const [newTimeFrom, setNewTimeFrom] = useState("");
  const [newTimeTo, setNewTimeTo] = useState("");

  useEffect(() => {
    const fetchSupplier = async () => {
      try {
        const response = await api.get(`/suppliers/${id}`);
        setSupplier(response.data);
      } catch (error) {
        console.error("Failed to fetch supplier:", error);
      }
    };

    const fetchResources = async () => {
      try {
        const reservedResponse = await api.get(`/suppliers/${id}/resources/reserved`);
        const unreservedResponse = await api.get(`/suppliers/${id}/resources/unreserved`);

        setReservedResources(reservedResponse.data);
        setUnreservedResources(unreservedResponse.data);
      } catch (error) {
        console.error("Failed to fetch resources:", error);
      }
    };

    fetchSupplier();
    fetchResources();
  }, [id]);

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("role");
    localStorage.removeItem("userId");
    window.location.href = "/login";
  };

  const filteredReserved = reservedResources.filter(res =>
    res.name.toLowerCase().includes(search.toLowerCase())
  );

  const filteredUnreserved = unreservedResources.filter(res =>
    res.name.toLowerCase().includes(search.toLowerCase())
  );

  const handleAddResourceClick = () => {
    setShowModal(true);
  };

  const handleModalClose = () => {
    setShowModal(false);
    // Reset forme
    setNewResourceType("");
    setNewSupplier("");
    setNewAmount("");
    setNewLocation("");
    setNewTimeFrom("");
    setNewTimeTo("");
  };

  const handleSubmitNewResource = async (e) => {
    e.preventDefault();

    try {
      const newResource = {
      SupplierId: newSupplier || id,
      Name: newResourceType,
      ResourceType: newResourceType,
      Description: "",
      Amount: parseInt(newAmount, 10),
      LocationOnEvent: newLocation,
      TimeFrom: newTimeFrom,
      TimeTo: newTimeTo,
      IsReserved: false,
    };



      await api.post(`/suppliers/${id}/resources`, newResource);

      const unreservedResponse = await api.get(`/suppliers/${id}/resources/unreserved`);
      setUnreservedResources(unreservedResponse.data);

      handleModalClose();
    } catch (error) {
      console.error("Failed to add new resource:", error);
    }
  };

  return (
    <>
      <header className="supplier-header">
        <div className="logo-container">
          <img src={logo} alt="OrganizeIT Logo" className="logo-img" />
          <span className="logo-text">OrganizeIT</span>
        </div>
        <button className="logout-button" onClick={handleLogout}>Logout</button>
      </header>

      <main className="content">
        <h2>My resources</h2>
        <p className="supplier-name">{supplier ? `${supplier.name} ${supplier.surname}` : "Your name and surname"}</p>

        <div className="tab-bar">
          <button
            className={`tab ${activeTab === "reserved" ? "active" : ""}`}
            onClick={() => setActiveTab("reserved")}
          >
            Reserved resources
          </button>
          <button
            className={`tab ${activeTab === "unreserved" ? "active" : ""}`}
            onClick={() => setActiveTab("unreserved")}
          >
            Unreserved resources
          </button>
        </div>

        <div className="filters">
          <input
            type="text"
            placeholder="Search resource..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <select value={locationFilter} onChange={e => setLocationFilter(e.target.value)}>
            <option>All locations</option>
            {}
          </select>
          <input
            type="date"
            value={dateFilter}
            onChange={e => setDateFilter(e.target.value)}
          />
          <button className="delete-filters" onClick={() => { setSearch(""); setLocationFilter("All locations"); setDateFilter(""); }}>
            Delete filters
          </button>
        </div>

        {activeTab === "reserved" && (
          <div className="resource-list">
            {filteredReserved.length ? (
              filteredReserved.map((res) => (
                <div key={res.id} className="resource-card">
                  <h3>{res.name}</h3>
                  <div className="resource-tags">
                    <span>Event name</span>
                    <span>Date</span>
                    <span>City</span>
                    <span>Time</span>
                    <span>Amount</span>
                  </div>
                </div>
              ))
            ) : (
              <p>Nema resursa za prikaz.</p>
            )}
          </div>
        )}

        {activeTab === "unreserved" && (
          <>
            <button className="add-resource" onClick={handleAddResourceClick}>+ Add new resource</button>
            <div className="resource-list">
              {filteredUnreserved.length ? (
                filteredUnreserved.map((res) => (
                  <div key={res.id} className="resource-card">
                    <h3>{res.name}</h3>
                    <div className="resource-tags">
                      <span>Amount</span>
                      <span>Type</span>
                    </div>
                  </div>
                ))
              ) : (
                <p>Nema nerezervisanih resursa za prikaz.</p>
              )}
            </div>
          </>
        )}

        {showModal && (
          <div className="modal-overlay">
            <div className="modal-content">
              <h3>Add new resource</h3>
              <form onSubmit={handleSubmitNewResource}>
                <label>
                  Resource type
                  <select
                    value={newResourceType}
                    onChange={e => setNewResourceType(e.target.value)}
                    required
                  >
                    <option value="">Select type</option>
                    <option value="Type1">Type1</option>
                    <option value="Type2">Type2</option>
                  </select>
                </label>

                <label>
                  Supplier
                  <select
                    value={newSupplier}
                    onChange={e => setNewSupplier(e.target.value)}
                  >
                    <option value="">Default (You)</option>
                    {}
                  </select>
                </label>

                <label>
                  Amount
                  <input
                    type="number"
                    value={newAmount}
                    onChange={e => setNewAmount(e.target.value)}
                    required
                    min={1}
                  />
                </label>

                <label>
                  Location on the event
                  <input
                    type="text"
                    value={newLocation}
                    onChange={e => setNewLocation(e.target.value)}
                  />
                </label>

                <label>
                  Time from
                  <input
                    type="time"
                    value={newTimeFrom}
                    onChange={e => setNewTimeFrom(e.target.value)}
                  />
                </label>

                <label>
                  Time to
                  <input
                    type="time"
                    value={newTimeTo}
                    onChange={e => setNewTimeTo(e.target.value)}
                  />
                </label>

                <div className="modal-buttons">
                  <button type="button" onClick={handleModalClose}>Cancel</button>
                  <button type="submit" className="submit-btn">Add new resource</button>
                </div>
              </form>
            </div>
          </div>
        )}
      </main>
    </>
  );
}
