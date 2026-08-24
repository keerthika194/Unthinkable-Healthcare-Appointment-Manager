import React from 'react';

const StatusBadge = ({ status }) => {
  const statusConfig = {
    confirmed: { class: 'badge-success', label: 'Confirmed' },
    cancelled: { class: 'badge-danger', label: 'Cancelled' },
    completed: { class: 'badge-info', label: 'Completed' },
    no_show: { class: 'badge-warning', label: 'No Show' },
    low: { class: 'badge-success', label: 'Low Urgency' },
    medium: { class: 'badge-warning', label: 'Med Urgency' },
    high: { class: 'badge-danger', label: 'High Urgency' }
  };

  const config = statusConfig[status?.toLowerCase()] || { class: 'badge-info', label: status };

  return (
    <span className={`badge ${config.class}`}>
      {config.label}
    </span>
  );
};

export default StatusBadge;
