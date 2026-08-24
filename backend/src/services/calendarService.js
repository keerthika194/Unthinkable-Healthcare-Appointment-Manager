const { google } = require('googleapis');
const env = require('../config/env');

const oauth2Client = new google.auth.OAuth2(
  env.GOOGLE_CLIENT_ID,
  env.GOOGLE_CLIENT_SECRET,
  env.GOOGLE_REDIRECT_URI
);

function getOAuthUrl() {
  return oauth2Client.generateAuthUrl({
    access_type: 'offline',
    scope: ['https://www.googleapis.com/auth/calendar.events'],
    prompt: 'consent'
  });
}

async function exchangeCode(code) {
  const { tokens } = await oauth2Client.getToken(code);
  return tokens;
}

function getCalendarClient(refreshToken) {
  const client = new google.auth.OAuth2(
    env.GOOGLE_CLIENT_ID,
    env.GOOGLE_CLIENT_SECRET,
    env.GOOGLE_REDIRECT_URI
  );
  client.setCredentials({ refresh_token: refreshToken });
  return google.calendar({ version: 'v3', auth: client });
}

async function createCalendarEvent(refreshToken, eventDetails) {
  if (!refreshToken) return null;
  try {
    const calendar = getCalendarClient(refreshToken);
    const event = {
      summary: eventDetails.summary,
      description: eventDetails.description,
      start: {
        dateTime: eventDetails.startDateTime,
        timeZone: 'UTC', // Simplified for generic usage
      },
      end: {
        dateTime: eventDetails.endDateTime,
        timeZone: 'UTC',
      },
      attendees: eventDetails.attendeeEmail ? [{ email: eventDetails.attendeeEmail }] : [],
    };

    const response = await calendar.events.insert({
      calendarId: 'primary',
      resource: event,
      sendUpdates: 'all'
    });
    return response.data.id;
  } catch (error) {
    console.error('Error creating calendar event:', error);
    return null;
  }
}

async function deleteCalendarEvent(refreshToken, eventId) {
  if (!refreshToken || !eventId) return;
  try {
    const calendar = getCalendarClient(refreshToken);
    await calendar.events.delete({
      calendarId: 'primary',
      eventId: eventId,
    });
  } catch (error) {
    console.error('Error deleting calendar event:', error);
  }
}

async function updateCalendarEvent(refreshToken, eventId, eventDetails) {
  if (!refreshToken || !eventId) return null;
  try {
    const calendar = getCalendarClient(refreshToken);
    const event = {
      summary: eventDetails.summary,
      description: eventDetails.description,
      start: {
        dateTime: eventDetails.startDateTime,
        timeZone: 'UTC',
      },
      end: {
        dateTime: eventDetails.endDateTime,
        timeZone: 'UTC',
      },
    };

    const response = await calendar.events.update({
      calendarId: 'primary',
      eventId: eventId,
      resource: event,
    });
    return response.data.id;
  } catch (error) {
    console.error('Error updating calendar event:', error);
    return null;
  }
}

module.exports = {
  getOAuthUrl,
  exchangeCode,
  createCalendarEvent,
  deleteCalendarEvent,
  updateCalendarEvent
};
