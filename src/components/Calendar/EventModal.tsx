import React, { useState, useEffect } from 'react';
import { X, Calendar, Clock, MapPin, Tag, Trash2, Save } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useForm } from 'react-hook-form';
import type { CalendarEvent, EventFormData } from '@/types';

interface EventModalProps {
  isOpen: boolean;
  event: CalendarEvent | null;
  onClose: () => void;
  onSave: (event: CalendarEvent) => void;
  onDelete: (eventId: string) => void;
}

const priorityOptions = [
  { value: 'p1', label: 'P1 - Critical', color: 'text-priority-p1-600' },
  { value: 'p2', label: 'P2 - High', color: 'text-priority-p2-600' },
  { value: 'p3', label: 'P3 - Medium', color: 'text-priority-p3-600' },
  { value: 'p4', label: 'P4 - Low', color: 'text-priority-p4-600' },
  { value: 'p5', label: 'P5 - Optional', color: 'text-priority-p5-600' },
];

const categoryOptions = [
  'Work',
  'Personal',
  'Meeting',
  'Appointment',
  'Travel',
  'Health',
  'Education',
  'Social',
  'Other',
];

const EventModal: React.FC<EventModalProps> = ({
  isOpen,
  event,
  onClose,
  onSave,
  onDelete,
}) => {
  const [isDeleting, setIsDeleting] = useState(false);
  const isNewEvent = !event?.id || event.id === '';

  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors },
  } = useForm<EventFormData>({
    defaultValues: {
      title: '',
      description: '',
      start: new Date(),
      end: new Date(),
      priority: 'p3',
      category: '',
      location: '',
      isAllDay: false,
      reminders: [],
    },
  });

  const isAllDay = watch('isAllDay');

  // Helper function to format date for datetime-local input
  const formatDateForInput = (date: Date, isAllDay: boolean = false) => {
    if (!date || !(date instanceof Date)) return '';
    
    if (isAllDay) {
      return date.toISOString().split('T')[0];
    }
    
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    const hours = String(date.getHours()).padStart(2, '0');
    const minutes = String(date.getMinutes()).padStart(2, '0');
    return `${year}-${month}-${day}T${hours}:${minutes}`;
  };

  useEffect(() => {
    if (event && isOpen) {
      try {
        const startDate = event.start instanceof Date ? event.start : new Date(event.start);
        const endDate = event.end instanceof Date ? event.end : new Date(event.end);
        
        reset({
          title: event.title || '',
          description: event.description || '',
          start: startDate,
          end: endDate,
          priority: event.priority || 'p3',
          category: event.category || '',
          location: event.location || '',
          isAllDay: event.isAllDay || false,
          reminders: event.reminders || [],
        });
      } catch (error) {
        console.error('Error setting form data:', error);
        // Reset with default values if there's an error
        reset({
          title: '',
          description: '',
          start: new Date(),
          end: new Date(Date.now() + 60 * 60 * 1000), // 1 hour later
          priority: 'p3',
          category: '',
          location: '',
          isAllDay: false,
          reminders: [],
        });
      }
    } else if (isOpen && !event) {
      // New event
      const now = new Date();
      const oneHourLater = new Date(now.getTime() + 60 * 60 * 1000);
      
      reset({
        title: '',
        description: '',
        start: now,
        end: oneHourLater,
        priority: 'p3',
        category: '',
        location: '',
        isAllDay: false,
        reminders: [],
      });
    }
  }, [event, isOpen, reset]);

  const onSubmit = (data: EventFormData) => {
    try {
      // Ensure dates are properly formatted
      const startDate = data.start instanceof Date ? data.start : new Date(data.start);
      const endDate = data.end instanceof Date ? data.end : new Date(data.end);
      
      // Validate dates
      if (isNaN(startDate.getTime()) || isNaN(endDate.getTime())) {
        alert('Please enter valid dates');
        return;
      }
      
      if (startDate >= endDate) {
        alert('End time must be after start time');
        return;
      }

      const eventData: CalendarEvent = {
        id: event?.id || Date.now().toString(),
        title: data.title.trim(),
        description: data.description?.trim(),
        start: startDate,
        end: endDate,
        priority: data.priority,
        category: data.category,
        location: data.location?.trim(),
        isAllDay: data.isAllDay,
        reminders: data.reminders || [],
        createdAt: event?.createdAt || new Date(),
        updatedAt: new Date(),
      };

      onSave(eventData);
    } catch (error) {
      console.error('Error saving event:', error);
      alert('Error saving event. Please try again.');
    }
  };

  const handleDelete = () => {
    if (event?.id) {
      setIsDeleting(true);
      setTimeout(() => {
        onDelete(event.id);
        setIsDeleting(false);
      }, 300);
    }
  };

  // Utility function for formatting datetime-local input values
  // const formatDateTimeLocal = (date: Date) => {
  //   const year = date.getFullYear();
  //   const month = String(date.getMonth() + 1).padStart(2, '0');
  //   const day = String(date.getDate()).padStart(2, '0');
  //   const hours = String(date.getHours()).padStart(2, '0');
  //   const minutes = String(date.getMinutes()).padStart(2, '0');
  //   return `${year}-${month}-${day}T${hours}:${minutes}`;
  // };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 overflow-y-auto">
          <div className="flex min-h-screen items-center justify-center p-4">
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black bg-opacity-25"
              onClick={onClose}
            />

            {/* Modal */}
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative w-full max-w-2xl bg-white/95 backdrop-blur-xl rounded-2xl shadow-2xl border border-slate-200/60"
            >
              {/* Header */}
              <div className="flex items-center justify-between p-6 border-b border-slate-200/60 bg-gradient-to-r from-slate-50/80 to-blue-50/40 rounded-t-2xl">
                <div className="flex items-center space-x-3">
                  <div className="w-10 h-10 bg-gradient-to-r from-blue-500 to-blue-600 rounded-full flex items-center justify-center shadow-sm">
                    <Calendar className="h-5 w-5 text-white" />
                  </div>
                  <h2 className="text-xl font-bold bg-gradient-to-r from-slate-800 to-slate-600 bg-clip-text text-transparent">
                    {isNewEvent ? 'Create New Event' : 'Edit Event'}
                  </h2>
                </div>
                <button
                  onClick={onClose}
                  className="p-2 hover:bg-white/80 rounded-full transition-all duration-200 hover:shadow-sm"
                >
                  <X className="h-5 w-5 text-slate-500" />
                </button>
              </div>

              {/* Form */}
              <form onSubmit={handleSubmit(onSubmit)} className="p-6 space-y-6">
                {/* Title */}
                <div>
                  <label className="form-label">
                    <Calendar className="inline h-4 w-4 mr-2" />
                    Event Title *
                  </label>
                  <input
                    {...register('title', { required: 'Title is required' })}
                    className="form-input"
                    placeholder="Enter event title"
                  />
                  {errors.title && (
                    <p className="mt-1 text-sm text-red-600">{errors.title.message}</p>
                  )}
                </div>

                {/* Description */}
                <div>
                  <label className="form-label">Description</label>
                  <textarea
                    {...register('description')}
                    rows={3}
                    className="form-input resize-none"
                    placeholder="Add event description (optional)"
                  />
                </div>

                {/* All Day Toggle */}
                <div className="flex items-center space-x-3">
                  <input
                    {...register('isAllDay')}
                    type="checkbox"
                    id="isAllDay"
                    className="h-4 w-4 text-blue-600 rounded border-gray-300 focus:ring-blue-500"
                  />
                  <label htmlFor="isAllDay" className="text-sm font-medium text-text-primary">
                    All day event
                  </label>
                </div>

                {/* Date and Time */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="form-label">
                      <Clock className="inline h-4 w-4 mr-2" />
                      Start {isAllDay ? 'Date' : 'Date & Time'} *
                    </label>
                    <input
                      {...register('start', { 
                        required: 'Start time is required',
                        setValueAs: (value) => {
                          if (!value) return new Date();
                          return new Date(value);
                        }
                      })}
                      type={isAllDay ? 'date' : 'datetime-local'}
                      className="form-input"
                      defaultValue={formatDateForInput(watch('start'), isAllDay)}
                      onChange={(e) => {
                        const newDate = e.target.value ? new Date(e.target.value) : new Date();
                        setValue('start', newDate, { shouldValidate: true });
                      }}
                    />
                    {errors.start && (
                      <p className="mt-1 text-sm text-red-600">{errors.start.message}</p>
                    )}
                  </div>

                  <div>
                    <label className="form-label">
                      End {isAllDay ? 'Date' : 'Date & Time'} *
                    </label>
                    <input
                      {...register('end', { 
                        required: 'End time is required',
                        setValueAs: (value) => {
                          if (!value) return new Date();
                          return new Date(value);
                        }
                      })}
                      type={isAllDay ? 'date' : 'datetime-local'}
                      className="form-input"
                      defaultValue={formatDateForInput(watch('end'), isAllDay)}
                      onChange={(e) => {
                        const newDate = e.target.value ? new Date(e.target.value) : new Date();
                        setValue('end', newDate, { shouldValidate: true });
                      }}
                    />
                    {errors.end && (
                      <p className="mt-1 text-sm text-red-600">{errors.end.message}</p>
                    )}
                  </div>
                </div>

                {/* Priority and Category */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="form-label">
                      <Tag className="inline h-4 w-4 mr-2" />
                      Priority
                    </label>
                    <select {...register('priority')} className="form-input">
                      {priorityOptions.map((option) => (
                        <option key={option.value} value={option.value}>
                          {option.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="form-label">Category</label>
                    <select {...register('category')} className="form-input">
                      <option value="">Select category</option>
                      {categoryOptions.map((category) => (
                        <option key={category} value={category}>
                          {category}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Location */}
                <div>
                  <label className="form-label">
                    <MapPin className="inline h-4 w-4 mr-2" />
                    Location
                  </label>
                  <input
                    {...register('location')}
                    className="form-input"
                    placeholder="Add location (optional)"
                  />
                </div>

                {/* Actions */}
                <div className="flex items-center justify-between pt-6 border-t border-border-light">
                  <div>
                    {!isNewEvent && (
                      <motion.button
                        type="button"
                        onClick={handleDelete}
                        disabled={isDeleting}
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.98 }}
                        className="flex items-center space-x-2 px-4 py-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors disabled:opacity-50"
                      >
                        <Trash2 className="h-4 w-4" />
                        <span>{isDeleting ? 'Deleting...' : 'Delete Event'}</span>
                      </motion.button>
                    )}
                  </div>

                  <div className="flex items-center space-x-3">
                    <button
                      type="button"
                      onClick={onClose}
                      className="btn-secondary"
                    >
                      Cancel
                    </button>
                    <motion.button
                      type="submit"
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                      className="btn-primary flex items-center space-x-2"
                    >
                      <Save className="h-4 w-4" />
                      <span>{isNewEvent ? 'Create Event' : 'Save Changes'}</span>
                    </motion.button>
                  </div>
                </div>
              </form>
            </motion.div>
          </div>
        </div>
      )}
    </AnimatePresence>
  );
};

export default EventModal;