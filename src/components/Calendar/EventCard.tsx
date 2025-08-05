import React from 'react';
import { Clock, MapPin, Users } from 'lucide-react';
import { motion } from 'framer-motion';
import { useSettings } from '@/contexts/SettingsContext';
import type { CalendarEvent } from '@/types';

interface EventCardProps {
  event: CalendarEvent;
  className?: string;
  onClick?: () => void;
}

const EventCard: React.FC<EventCardProps> = ({ event, className = '', onClick }) => {
  const { formatTime } = useSettings();
  
  const priorityColors = {
    p1: 'border-priority-p1-500 bg-priority-p1-50 text-priority-p1-700',
    p2: 'border-priority-p2-500 bg-priority-p2-50 text-priority-p2-700',
    p3: 'border-priority-p3-500 bg-priority-p3-50 text-priority-p3-700',
    p4: 'border-priority-p4-500 bg-priority-p4-50 text-priority-p4-700',
    p5: 'border-priority-p5-500 bg-priority-p5-50 text-priority-p5-700',
  };

  const priorityBadgeColors = {
    p1: 'priority-badge-p1',
    p2: 'priority-badge-p2',
    p3: 'priority-badge-p3',
    p4: 'priority-badge-p4',
    p5: 'priority-badge-p5',
  };

  const getDuration = () => {
    const duration = (event.end.getTime() - event.start.getTime()) / (1000 * 60);
    if (duration < 60) {
      return `${duration}m`;
    }
    const hours = Math.floor(duration / 60);
    const minutes = duration % 60;
    return minutes > 0 ? `${hours}h ${minutes}m` : `${hours}h`;
  };

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      whileHover={{ scale: 1.02, y: -2 }}
      transition={{ duration: 0.2 }}
      onClick={onClick}
      className={`
        group relative p-3 rounded-lg border-l-4 cursor-pointer
        ${priorityColors[event.priority]}
        hover:shadow-medium transition-all duration-200
        ${className}
      `}
    >
      {/* Priority Badge */}
      <div className="absolute top-2 right-2">
        <span className={`${priorityBadgeColors[event.priority]} px-2 py-1 text-xs font-medium rounded-full`}>
          {event.priority.toUpperCase()}
        </span>
      </div>

      {/* Event Title */}
      <h3 className="font-semibold text-sm line-clamp-2 pr-12 mb-2">
        {event.title}
      </h3>

      {/* Time and Duration */}
      <div className="flex items-center space-x-4 text-xs mb-2">
        <div className="flex items-center space-x-1">
          <Clock className="h-3 w-3" />
          <span>{formatTime(event.start)}</span>
        </div>
        <div className="flex items-center space-x-1">
          <span>•</span>
          <span>{getDuration()}</span>
        </div>
      </div>

      {/* Location */}
      {event.location && (
        <div className="flex items-center space-x-1 text-xs mb-2">
          <MapPin className="h-3 w-3" />
          <span className="truncate">{event.location}</span>
        </div>
      )}

      {/* Attendees */}
      {event.attendees && event.attendees.length > 0 && (
        <div className="flex items-center space-x-1 text-xs mb-2">
          <Users className="h-3 w-3" />
          <span>{event.attendees.length} attendee{event.attendees.length > 1 ? 's' : ''}</span>
        </div>
      )}

      {/* Description Preview */}
      {event.description && (
        <p className="text-xs opacity-75 line-clamp-2 mt-2">
          {event.description}
        </p>
      )}

      {/* Category Tag */}
      {event.category && (
        <div className="mt-2">
          <span className="inline-block px-2 py-1 text-xs bg-white bg-opacity-50 rounded-full">
            {event.category}
          </span>
        </div>
      )}

      {/* Hover Effect Overlay */}
      <div className="absolute inset-0 bg-white bg-opacity-0 group-hover:bg-opacity-10 rounded-lg transition-all duration-200" />
    </motion.div>
  );
};

export default EventCard;