import React, { useState, useRef, useEffect } from 'react';
import { useDrop } from 'react-dnd';
import { motion } from 'framer-motion';
import type { CalendarEvent } from '@/types';

interface TimeGridProps {
  events: CalendarEvent[];
  date: Date;
  onEventMove: (eventId: string, newStart: Date, newEnd: Date) => void;
  onTimeSlotClick: (start: Date, end: Date) => void;
  workingHours?: {
    start: number; // Hour in 24h format
    end: number;   // Hour in 24h format
  };
}

interface TimeSlot {
  start: Date;
  end: Date;
  hour: number;
  minute: number;
}

const TimeGrid: React.FC<TimeGridProps> = ({
  events,
  date,
  onEventMove,
  onTimeSlotClick,
  workingHours = { start: 9, end: 17 },
}) => {
  const [currentTime, setCurrentTime] = useState(new Date());
  const gridRef = useRef<HTMLDivElement | null>(null);

  // Update current time every minute
  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentTime(new Date());
    }, 60000);

    return () => clearInterval(interval);
  }, []);

  // Generate time slots (15-minute intervals)
  const generateTimeSlots = (): TimeSlot[] => {
    const slots: TimeSlot[] = [];
    const startOfDay = new Date(date);
    startOfDay.setHours(0, 0, 0, 0);

    for (let hour = 0; hour < 24; hour++) {
      for (let minute = 0; minute < 60; minute += 15) {
        const start = new Date(startOfDay);
        start.setHours(hour, minute);
        
        const end = new Date(start);
        end.setMinutes(end.getMinutes() + 15);

        slots.push({ start, end, hour, minute });
      }
    }

    return slots;
  };

  const timeSlots = generateTimeSlots();

  // Check if current time should be shown
  const isToday = date.toDateString() === new Date().toDateString();

  // Get current time position
  const getCurrentTimePosition = () => {
    if (!isToday) return null;

    const now = new Date();
    const hours = now.getHours();
    const minutes = now.getMinutes();
    const totalMinutes = hours * 60 + minutes;
    const position = (totalMinutes / (24 * 60)) * 100;

    return position;
  };

  const currentTimePosition = getCurrentTimePosition();

  // Format hour labels
  const formatHour = (hour: number) => {
    if (hour === 0) return '12 AM';
    if (hour === 12) return '12 PM';
    if (hour > 12) return `${hour - 12} PM`;
    return `${hour} AM`;
  };

  // Check if time slot is within working hours
  const isWorkingHour = (hour: number) => {
    return hour >= workingHours.start && hour < workingHours.end;
  };

  // Get events for current date
  const dayEvents = events.filter(event => {
    const eventDate = new Date(event.start);
    return eventDate.toDateString() === date.toDateString();
  });

  // Calculate event positioning
  const getEventStyle = (event: CalendarEvent) => {
    const start = new Date(event.start);
    const end = new Date(event.end);
    
    const startMinutes = start.getHours() * 60 + start.getMinutes();
    const endMinutes = end.getHours() * 60 + end.getMinutes();
    
    const top = (startMinutes / (24 * 60)) * 100;
    const height = ((endMinutes - startMinutes) / (24 * 60)) * 100;

    return {
      top: `${top}%`,
      height: `${Math.max(height, 1)}%`, // Minimum height
      left: '60px',
      right: '8px',
    };
  };

  // Drop zone configuration
  const [{ isOver }, drop] = useDrop({
    accept: 'event',
    drop: (item: { eventId: string }, monitor) => {
      const clientOffset = monitor.getClientOffset();
      if (!clientOffset || !gridRef.current) return;

      const gridRect = gridRef.current.getBoundingClientRect();
      const relativeY = clientOffset.y - gridRect.top;
      const percentage = relativeY / gridRect.height;
      const totalMinutes = percentage * 24 * 60;
      
      const newHour = Math.floor(totalMinutes / 60);
      const newMinute = Math.floor((totalMinutes % 60) / 15) * 15; // Snap to 15-minute intervals

      const event = events.find(e => e.id === item.eventId);
      if (event) {
        const duration = event.end.getTime() - event.start.getTime();
        const newStart = new Date(date);
        newStart.setHours(newHour, newMinute, 0, 0);
        
        const newEnd = new Date(newStart.getTime() + duration);
        
        onEventMove(item.eventId, newStart, newEnd);
      }
    },
    collect: (monitor) => ({
      isOver: monitor.isOver(),
    }),
  });

  const handleTimeSlotClick = (slot: TimeSlot) => {
    const endTime = new Date(slot.start);
    endTime.setHours(endTime.getHours() + 1); // Default 1-hour duration
    onTimeSlotClick(slot.start, endTime);
  };

  return (
    <div
      ref={(node) => {
        drop(node);
        gridRef.current = node;
      }}
      className={`relative h-full overflow-y-auto ${isOver ? 'bg-blue-50' : ''}`}
      style={{ minHeight: '1440px' }} // 24 hours * 60px per hour
    >
      {/* Hour Labels and Grid Lines */}
      {Array.from({ length: 24 }, (_, hour) => (
        <div
          key={hour}
          className="relative flex"
          style={{ height: '60px' }}
        >
          {/* Hour Label */}
          <div className="w-14 flex-shrink-0 px-2 py-1 text-xs text-text-secondary border-r border-border-light">
            {hour > 0 && formatHour(hour)}
          </div>

          {/* Time Slots */}
          <div className="flex-1 relative">
            {/* Working hours background */}
            {isWorkingHour(hour) && (
              <div className="absolute inset-0 bg-blue-25 opacity-30" />
            )}

            {/* Quarter-hour slots */}
            {[0, 15, 30, 45].map((minute) => {
              const slotIndex = hour * 4 + minute / 15;
              const slot = timeSlots[slotIndex];
              
              return (
                <div
                  key={minute}
                  onClick={() => handleTimeSlotClick(slot)}
                  className="absolute inset-x-0 h-1/4 border-b border-border-light hover:bg-blue-50 cursor-pointer transition-colors"
                  style={{ top: `${(minute / 60) * 100}%` }}
                />
              );
            })}

            {/* Hour line */}
            <div className="absolute inset-x-0 top-0 border-t-2 border-border-medium" />
          </div>
        </div>
      ))}

      {/* Current Time Indicator */}
      {isToday && currentTimePosition !== null && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="absolute left-0 right-0 z-20 pointer-events-none"
          style={{ top: `${currentTimePosition}%` }}
        >
          <div className="flex items-center">
            <div className="w-14 flex-shrink-0 px-2">
              <div className="bg-red-500 text-white text-xs px-1 py-0.5 rounded text-center">
                {currentTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </div>
            </div>
            <div className="flex-1 h-0.5 bg-red-500" />
          </div>
        </motion.div>
      )}

      {/* Events */}
      {dayEvents.map((event) => (
        <motion.div
          key={event.id}
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className={`absolute z-10 rounded-lg border-l-4 p-2 cursor-move shadow-soft priority-${event.priority}`}
          style={getEventStyle(event)}
          draggable
          onDrag={(_, info) => {
            // Handle drag with motion values
            console.log('Dragging event:', event.id, info);
          }}
        >
          <div className="text-sm font-medium truncate">{event.title}</div>
          {event.location && (
            <div className="text-xs truncate opacity-75">{event.location}</div>
          )}
          <div className="text-xs opacity-75">
            {event.start.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} -
            {event.end.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
          </div>
        </motion.div>
      ))}

      {/* Drop indicator */}
      {isOver && (
        <div className="absolute inset-0 border-2 border-dashed border-blue-400 bg-blue-50 bg-opacity-50 pointer-events-none z-30 rounded-lg" />
      )}
    </div>
  );
};

export default TimeGrid;