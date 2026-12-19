import { z } from 'zod';
import { easternInstant, jacksonvilleDay } from '../../supabase/functions/_shared/jacksonville.ts';

const optionalUrl = z.string().trim().url('Enter a valid web address').regex(/^https?:\/\//i, 'Use http or https').or(z.literal('')).optional();
const amount = z.preprocess(value => value === '' ? undefined : value, z.coerce.number().nonnegative().optional());
const fields = z.object({
  title: z.string().trim().min(1, 'Event title is required').max(100),
  category: z.enum(['music', 'sports', 'family', 'food', 'arts', 'community', 'business', 'nightlife'], {
    required_error: 'Please select a category',
  }),
  description: z.string().trim().min(1, 'Description is required').max(2000),
  startDate: z.string().min(1, 'Start date is required'),
  startTime: z.string().optional(),
  endDate: z.string().optional(),
  endTime: z.string().optional(),
  isAllDay: z.boolean().default(false),
  isVirtual: z.boolean().default(false),
  venueName: z.string().trim().optional(),
  streetAddress: z.string().trim().optional(),
  city: z.string().trim().default('Jacksonville'),
  state: z.string().default('FL'),
  zipCode: z.string().trim().optional(),
  neighborhoodId: z.string().optional(),
  virtualEventUrl: optionalUrl,
  priceType: z.enum(['free', 'paid', 'donation']).default('free'),
  priceMin: amount,
  priceMax: amount,
  ticketUrl: optionalUrl,
  organizerName: z.string().trim().min(1, 'Organizer name is required'),
});

export type EventSubmissionFormData = z.infer<typeof fields>;

export function eventInstants(data: EventSubmissionFormData) {
  return {
    start: easternInstant(data.startDate, data.isAllDay ? '00:00' : data.startTime || ''),
    end: data.isAllDay || data.endDate || data.endTime
      ? easternInstant(data.endDate || data.startDate, data.isAllDay ? '23:59:59' : data.endTime || '23:59:59')
      : null,
  };
}

export const eventSubmissionSchema = fields.superRefine((data, context) => {
  const issue = (key: keyof EventSubmissionFormData, message: string) =>
    context.addIssue({code: 'custom', path: [key], message});

  if (data.isVirtual) {
    if (!data.virtualEventUrl) issue('virtualEventUrl', 'Provide a public registration or event page');
  } else {
    if (!data.venueName) issue('venueName', 'Venue name is required');
    if (!data.streetAddress) issue('streetAddress', 'Street address is required');
    if (!data.city) issue('city', 'City is required');
    if (!/^\d{5}(-\d{4})?$/.test(data.zipCode || '')) issue('zipCode', 'Enter a valid ZIP code');
  }
  const {start, end} = eventInstants(data);
  if (!start) issue(data.isAllDay ? 'startDate' : 'startTime', 'Choose a valid Jacksonville date and time');
  else if (data.startDate < jacksonvilleDay() || (!data.isAllDay && +start < Date.now())) {
    issue(data.startDate < jacksonvilleDay() ? 'startDate' : 'startTime', 'Choose an upcoming date and time');
  }
  if ((data.endDate || data.endTime) && (!end || (start && end <= start))) {
    issue(data.isAllDay || !data.endTime ? 'endDate' : 'endTime', 'The event must end after it starts');
  }
  if (data.priceType === 'paid' && data.priceMax != null && data.priceMin != null && data.priceMax < data.priceMin) {
    issue('priceMax', 'Maximum price must be at least the minimum');
  }
});
