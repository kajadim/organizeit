import React from 'react';
import './ManageEventPageTickets.css';
import { FaUserFriends, FaTicketAlt, FaEuroSign } from 'react-icons/fa';

const colorMap = {
  standard: '#4a90e2',
  vip: '#a86be8',
  backstage: '#63ab67',
};

function ManageEventPageTickets({ ticketTypes, isFree, ticketStats, freeEventAttendees }) {
  const tickets = ticketTypes || [];

  const totalSold = tickets.reduce((acc, t) => acc + t.sold, 0);
  const totalAvailable = tickets.reduce((acc, t) => acc + t.quantity, 0);
  const totalIncome = tickets.reduce((acc, t) => acc + t.sold * t.price, 0);

  const ticketsAvailable = totalAvailable - totalSold;

  if (isFree) {
    return (
      <div className="free-event-registered">
        <FaUserFriends size={30} color="#3b3f94" />
        <div className="free-event-text">
          Prijavljeno korisnika: {freeEventAttendees || ticketStats?.totalSold || 0}
        </div>
      </div>
    );
  }

  return (
    <div className="tickets-tab-container">
      <div className="tickets-summary">
        <div className="summary-box">
          <div className="summary-icon"><FaUserFriends size={20} color="#3b3f94" /></div>
          <div className="label">Tickets sold</div>
          <div className="value">{totalSold}</div>
        </div>
        <div className="summary-box">
          <div className="summary-icon"><FaTicketAlt size={20} color="#ad8ded" /></div>
          <div className="label">Tickets available</div>
          <div className="value">{ticketsAvailable}</div>
        </div>
        <div className="summary-box">
          <div className="summary-icon"><FaEuroSign size={20} color="#63ab67" /></div>
          <div className="label">Total income</div>
          <div className="value">{totalIncome}$</div>
        </div>
      </div>

      <div className="tickets-list">
        {tickets.length === 0 ? (
          <div style={{ color: "#888" }}>No tickets available.</div>
        ) : (
          tickets.map((ticket, i) => (
            <div key={ticket.id || i} className="ticket-item">
              <div className="ticket-info">
                <div className="ticket-type">
                  <span
                    className="sticker"
                    style={{ backgroundColor: colorMap[ticket.type.toLowerCase()] || '#999' }}
                  />
                  {ticket.type}
                </div>
                <div className="ticket-details">
                  {ticket.price}$ - {ticket.sold} sold / {ticket.quantity} total tickets
                </div>
              </div>
              <div className="ticket-income">
                {ticket.sold * ticket.price}$
                <div className="income-subtext">Total income</div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

export default ManageEventPageTickets;
