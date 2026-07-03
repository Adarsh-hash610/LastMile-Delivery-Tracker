import React from 'react';
import OrderStatusBadge from './OrderStatusBadge.jsx';

const TrackingTimeline = ({ history }) => {
  if (!history || history.length === 0) {
    return <p className="text-gray-500 text-sm">No tracking history yet.</p>;
  }

  return (
    <ol className="relative border-l-2 border-gray-200 ml-2">
      {history.map((entry, idx) => (
        <li key={entry._id || idx} className="mb-6 ml-4">
          <div className="absolute w-3 h-3 bg-brand-600 rounded-full -left-[7px] border-2 border-white" />
          <time className="mb-1 text-xs font-normal text-gray-400 block">
            {new Date(entry.createdAt).toLocaleString()}
          </time>
          <div className="flex items-center gap-2 mb-1">
            <OrderStatusBadge status={entry.status} />
            <span className="text-xs text-gray-500">
              by {entry.updatedBy?.name || 'system'} ({entry.updatedByRole})
            </span>
          </div>
          {entry.notes && <p className="text-sm text-gray-600">{entry.notes}</p>}
        </li>
      ))}
    </ol>
  );
};

export default TrackingTimeline;
