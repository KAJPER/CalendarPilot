import { Request, Response } from 'express';
import { EventService } from '@/services/eventService';
import { asyncHandler } from '@/middleware/errorHandler';
import { logger } from '@/utils/logger';

/**
 * Event controller class
 */
export class EventController {
  /**
   * Create a new event
   */
  static createEvent = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    if (!req.user) {
      res.status(401).json({
        success: false,
        message: 'Authentication required'
      });
      return;
    }

    const event = await EventService.createEvent(req.user.id, req.body);

    res.status(201).json({
      success: true,
      message: 'Event created successfully',
      data: event
    });
  });

  /**
   * Get events with filters
   */
  static getEvents = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    if (!req.user) {
      res.status(401).json({
        success: false,
        message: 'Authentication required'
      });
      return;
    }

    const filters = {
      startDate: req.query.startDate ? new Date(req.query.startDate as string) : undefined,
      endDate: req.query.endDate ? new Date(req.query.endDate as string) : undefined,
      categoryId: req.query.categoryId as string,
      status: req.query.status as any,
      priority: req.query.priority as any,
      page: req.query.page ? parseInt(req.query.page as string) : 1,
      limit: req.query.limit ? parseInt(req.query.limit as string) : 20
    };

    const result = await EventService.getEvents(req.user.id, filters);

    res.json({
      success: true,
      message: 'Events retrieved successfully',
      data: result
    });
  });

  /**
   * Get event by ID
   */
  static getEventById = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    if (!req.user) {
      res.status(401).json({
        success: false,
        message: 'Authentication required'
      });
      return;
    }

    const { id } = req.params;
    const event = await EventService.getEventById(req.user.id, id);

    res.json({
      success: true,
      message: 'Event retrieved successfully',
      data: event
    });
  });

  /**
   * Update event
   */
  static updateEvent = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    if (!req.user) {
      res.status(401).json({
        success: false,
        message: 'Authentication required'
      });
      return;
    }

    const { id } = req.params;
    const event = await EventService.updateEvent(req.user.id, id, req.body);

    res.json({
      success: true,
      message: 'Event updated successfully',
      data: event
    });
  });

  /**
   * Delete event
   */
  static deleteEvent = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    if (!req.user) {
      res.status(401).json({
        success: false,
        message: 'Authentication required'
      });
      return;
    }

    const { id } = req.params;
    await EventService.deleteEvent(req.user.id, id);

    res.json({
      success: true,
      message: 'Event deleted successfully'
    });
  });

  /**
   * Mark event as completed
   */
  static completeEvent = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    if (!req.user) {
      res.status(401).json({
        success: false,
        message: 'Authentication required'
      });
      return;
    }

    const { id } = req.params;
    const event = await EventService.completeEvent(req.user.id, id);

    res.json({
      success: true,
      message: 'Event marked as completed',
      data: event
    });
  });

  /**
   * Get today's events
   */
  static getTodayEvents = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    if (!req.user) {
      res.status(401).json({
        success: false,
        message: 'Authentication required'
      });
      return;
    }

    const events = await EventService.getTodayEvents(req.user.id);

    res.json({
      success: true,
      message: 'Today\'s events retrieved successfully',
      data: events
    });
  });

  /**
   * Get upcoming events
   */
  static getUpcomingEvents = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    if (!req.user) {
      res.status(401).json({
        success: false,
        message: 'Authentication required'
      });
      return;
    }

    const days = req.query.days ? parseInt(req.query.days as string) : 7;
    const events = await EventService.getUpcomingEvents(req.user.id, days);

    res.json({
      success: true,
      message: 'Upcoming events retrieved successfully',
      data: events
    });
  });

  /**
   * Bulk update events status
   */
  static bulkUpdateStatus = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    if (!req.user) {
      res.status(401).json({
        success: false,
        message: 'Authentication required'
      });
      return;
    }

    const { eventIds, status } = req.body;

    if (!Array.isArray(eventIds) || eventIds.length === 0) {
      res.status(400).json({
        success: false,
        message: 'Event IDs array is required'
      });
      return;
    }

    const updatePromises = eventIds.map(id => 
      EventService.updateEvent(req.user!.id, id, { status })
    );

    try {
      const updatedEvents = await Promise.all(updatePromises);

      res.json({
        success: true,
        message: `${updatedEvents.length} events updated successfully`,
        data: updatedEvents
      });
    } catch (error) {
      logger.error('Bulk update error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to update some events'
      });
    }
  });

  /**
   * Get event statistics
   */
  static getEventStats = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    if (!req.user) {
      res.status(401).json({
        success: false,
        message: 'Authentication required'
      });
      return;
    }

    const today = new Date();
    const startOfWeek = new Date(today.getFullYear(), today.getMonth(), today.getDate() - today.getDay());
    const endOfWeek = new Date(today.getFullYear(), today.getMonth(), today.getDate() - today.getDay() + 6, 23, 59, 59);

    const [todayEvents, weekEvents, upcomingEvents] = await Promise.all([
      EventService.getTodayEvents(req.user.id),
      EventService.getEvents(req.user.id, { startDate: startOfWeek, endDate: endOfWeek, limit: 1000 }),
      EventService.getUpcomingEvents(req.user.id, 7)
    ]);

    const stats = {
      today: {
        total: todayEvents.length,
        completed: todayEvents.filter(e => e.status === 'COMPLETED').length,
        pending: todayEvents.filter(e => e.status === 'SCHEDULED').length
      },
      thisWeek: {
        total: weekEvents.events.length,
        completed: weekEvents.events.filter(e => e.status === 'COMPLETED').length,
        pending: weekEvents.events.filter(e => e.status === 'SCHEDULED').length
      },
      upcoming: upcomingEvents.length
    };

    res.json({
      success: true,
      message: 'Event statistics retrieved successfully',
      data: stats
    });
  });
}