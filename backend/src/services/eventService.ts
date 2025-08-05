import { prisma } from '@/utils/database';
import { AppError } from '@/middleware/errorHandler';
import { logger } from '@/utils/logger';
import { parseRecurrence, getNextOccurrence, RecurrencePattern } from '@/utils/helpers';
import { Priority, Status, Event, Prisma } from '@prisma/client';

export interface CreateEventData {
  title: string;
  description?: string;
  startTime: Date;
  endTime: Date;
  priority?: Priority;
  location?: string;
  isAllDay?: boolean;
  categoryId?: string;
  recurrence?: RecurrencePattern;
}

export interface UpdateEventData {
  title?: string;
  description?: string;
  startTime?: Date;
  endTime?: Date;
  priority?: Priority;
  status?: Status;
  location?: string;
  isAllDay?: boolean;
  categoryId?: string;
  recurrence?: RecurrencePattern;
}

export interface EventFilters {
  startDate?: Date;
  endDate?: Date;
  categoryId?: string;
  status?: Status;
  priority?: Priority;
  page?: number;
  limit?: number;
}

export interface EventWithCategory extends Event {
  category?: {
    id: string;
    name: string;
    color: string;
  } | null;
}

/**
 * Event service class
 */
export class EventService {
  /**
   * Create a new event
   */
  static async createEvent(userId: string, data: CreateEventData): Promise<EventWithCategory> {
    const {
      title,
      description,
      startTime,
      endTime,
      priority = 'MEDIUM',
      location,
      isAllDay = false,
      categoryId,
      recurrence
    } = data;

    // Validate times
    if (new Date(endTime) <= new Date(startTime)) {
      throw new AppError('End time must be after start time', 400);
    }

    // Validate category ownership if provided
    if (categoryId) {
      const category = await prisma.category.findFirst({
        where: { id: categoryId, userId }
      });
      if (!category) {
        throw new AppError('Category not found or access denied', 404);
      }
    }

    // Check for overlapping events (optional warning)
    const overlappingEvents = await this.findOverlappingEvents(userId, startTime, endTime);
    if (overlappingEvents.length > 0) {
      logger.warn('Creating event with potential overlap:', { 
        userId, 
        title, 
        overlaps: overlappingEvents.length 
      });
    }

    try {
      const event = await prisma.event.create({
        data: {
          title,
          description,
          startTime: new Date(startTime),
          endTime: new Date(endTime),
          priority,
          location,
          isAllDay,
          userId,
          categoryId,
          recurrence: recurrence ? JSON.stringify(recurrence) : null
        },
        include: {
          category: {
            select: {
              id: true,
              name: true,
              color: true
            }
          }
        }
      });

      logger.info('Event created:', { eventId: event.id, userId, title });

      // If this is a recurring event, create future occurrences
      if (recurrence) {
        await this.createRecurringInstances(event.id, userId, event, recurrence);
      }

      return event;
    } catch (error) {
      logger.error('Event creation error:', error);
      throw new AppError('Failed to create event', 500);
    }
  }

  /**
   * Get events for a user with filters
   */
  static async getEvents(userId: string, filters: EventFilters = {}): Promise<{
    events: EventWithCategory[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  }> {
    const {
      startDate,
      endDate,
      categoryId,
      status,
      priority,
      page = 1,
      limit = 20
    } = filters;

    // Build where clause
    const where: Prisma.EventWhereInput = {
      userId,
      ...(categoryId && { categoryId }),
      ...(status && { status }),
      ...(priority && { priority }),
      ...(startDate || endDate) && {
        OR: [
          // Events that start within the range
          {
            startTime: {
              ...(startDate && { gte: startDate }),
              ...(endDate && { lte: endDate })
            }
          },
          // Events that end within the range
          {
            endTime: {
              ...(startDate && { gte: startDate }),
              ...(endDate && { lte: endDate })
            }
          },
          // Events that span the entire range
          ...(startDate && endDate) ? [{
            startTime: { lte: startDate },
            endTime: { gte: endDate }
          }] : []
        ]
      }
    };

    try {
      const [events, total] = await Promise.all([
        prisma.event.findMany({
          where,
          include: {
            category: {
              select: {
                id: true,
                name: true,
                color: true
              }
            }
          },
          orderBy: { startTime: 'asc' },
          skip: (page - 1) * limit,
          take: limit
        }),
        prisma.event.count({ where })
      ]);

      const totalPages = Math.ceil(total / limit);

      return {
        events,
        total,
        page,
        limit,
        totalPages
      };
    } catch (error) {
      logger.error('Get events error:', error);
      throw new AppError('Failed to retrieve events', 500);
    }
  }

  /**
   * Get event by ID
   */
  static async getEventById(userId: string, eventId: string): Promise<EventWithCategory> {
    try {
      const event = await prisma.event.findFirst({
        where: { id: eventId, userId },
        include: {
          category: {
            select: {
              id: true,
              name: true,
              color: true
            }
          }
        }
      });

      if (!event) {
        throw new AppError('Event not found', 404);
      }

      return event;
    } catch (error) {
      if (error instanceof AppError) throw error;
      logger.error('Get event by ID error:', error);
      throw new AppError('Failed to retrieve event', 500);
    }
  }

  /**
   * Update event
   */
  static async updateEvent(userId: string, eventId: string, data: UpdateEventData): Promise<EventWithCategory> {
    // Check if event exists and user owns it
    const existingEvent = await this.getEventById(userId, eventId);

    // Validate times if both are provided
    if (data.startTime && data.endTime && new Date(data.endTime) <= new Date(data.startTime)) {
      throw new AppError('End time must be after start time', 400);
    }

    // Validate category ownership if provided
    if (data.categoryId) {
      const category = await prisma.category.findFirst({
        where: { id: data.categoryId, userId }
      });
      if (!category) {
        throw new AppError('Category not found or access denied', 404);
      }
    }

    try {
      const event = await prisma.event.update({
        where: { id: eventId },
        data: {
          ...(data.title && { title: data.title }),
          ...(data.description !== undefined && { description: data.description }),
          ...(data.startTime && { startTime: new Date(data.startTime) }),
          ...(data.endTime && { endTime: new Date(data.endTime) }),
          ...(data.priority && { priority: data.priority }),
          ...(data.status && { status: data.status }),
          ...(data.location !== undefined && { location: data.location }),
          ...(data.isAllDay !== undefined && { isAllDay: data.isAllDay }),
          ...(data.categoryId !== undefined && { categoryId: data.categoryId }),
          ...(data.recurrence !== undefined && { 
            recurrence: data.recurrence ? JSON.stringify(data.recurrence) : null 
          })
        },
        include: {
          category: {
            select: {
              id: true,
              name: true,
              color: true
            }
          }
        }
      });

      logger.info('Event updated:', { eventId, userId });

      return event;
    } catch (error) {
      logger.error('Event update error:', error);
      throw new AppError('Failed to update event', 500);
    }
  }

  /**
   * Delete event
   */
  static async deleteEvent(userId: string, eventId: string): Promise<void> {
    // Check if event exists and user owns it
    await this.getEventById(userId, eventId);

    try {
      await prisma.event.delete({
        where: { id: eventId }
      });

      logger.info('Event deleted:', { eventId, userId });
    } catch (error) {
      logger.error('Event deletion error:', error);
      throw new AppError('Failed to delete event', 500);
    }
  }

  /**
   * Mark event as completed
   */
  static async completeEvent(userId: string, eventId: string): Promise<EventWithCategory> {
    return this.updateEvent(userId, eventId, { status: 'COMPLETED' });
  }

  /**
   * Get events for today
   */
  static async getTodayEvents(userId: string): Promise<EventWithCategory[]> {
    const today = new Date();
    const startOfDay = new Date(today.getFullYear(), today.getMonth(), today.getDate());
    const endOfDay = new Date(today.getFullYear(), today.getMonth(), today.getDate(), 23, 59, 59);

    const result = await this.getEvents(userId, {
      startDate: startOfDay,
      endDate: endOfDay,
      limit: 100
    });

    return result.events;
  }

  /**
   * Get upcoming events
   */
  static async getUpcomingEvents(userId: string, days: number = 7): Promise<EventWithCategory[]> {
    const now = new Date();
    const futureDate = new Date(now.getTime() + (days * 24 * 60 * 60 * 1000));

    const result = await this.getEvents(userId, {
      startDate: now,
      endDate: futureDate,
      limit: 50
    });

    return result.events.filter(event => new Date(event.startTime) > now);
  }

  /**
   * Find overlapping events
   */
  private static async findOverlappingEvents(
    userId: string, 
    startTime: Date, 
    endTime: Date,
    excludeEventId?: string
  ): Promise<Event[]> {
    return prisma.event.findMany({
      where: {
        userId,
        ...(excludeEventId && { id: { not: excludeEventId } }),
        status: { not: 'CANCELLED' },
        OR: [
          // Event starts during the time range
          {
            startTime: { lt: endTime },
            endTime: { gt: startTime }
          }
        ]
      }
    });
  }

  /**
   * Create recurring event instances
   */
  private static async createRecurringInstances(
    parentEventId: string,
    userId: string,
    baseEvent: Event,
    recurrence: RecurrencePattern,
    maxInstances: number = 50
  ): Promise<void> {
    const instances: Prisma.EventCreateManyInput[] = [];
    let currentDate = new Date(baseEvent.startTime);
    let instanceCount = 0;

    // Calculate duration
    const duration = new Date(baseEvent.endTime).getTime() - new Date(baseEvent.startTime).getTime();

    while (instanceCount < maxInstances) {
      const nextDate = getNextOccurrence(currentDate, recurrence);
      if (!nextDate) break;

      // Check if we've exceeded the end date
      if (recurrence.endDate && nextDate > recurrence.endDate) break;

      // Check if we've reached the count limit
      if (recurrence.count && instanceCount >= recurrence.count - 1) break;

      const nextEndTime = new Date(nextDate.getTime() + duration);

      instances.push({
        title: baseEvent.title,
        description: baseEvent.description,
        startTime: nextDate,
        endTime: nextEndTime,
        priority: baseEvent.priority,
        location: baseEvent.location,
        isAllDay: baseEvent.isAllDay,
        userId,
        categoryId: baseEvent.categoryId,
        recurrence: JSON.stringify({ ...recurrence, parentEventId })
      });

      currentDate = nextDate;
      instanceCount++;
    }

    if (instances.length > 0) {
      try {
        await prisma.event.createMany({ data: instances });
        logger.info(`Created ${instances.length} recurring instances for event:`, { parentEventId });
      } catch (error) {
        logger.error('Failed to create recurring instances:', error);
      }
    }
  }
}