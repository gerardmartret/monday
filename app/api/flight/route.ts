import { NextRequest, NextResponse } from 'next/server';
import axios from 'axios';

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const flightNumber = searchParams.get('flightNumber');

  if (!flightNumber) {
    return NextResponse.json({ error: 'Flight number is required' }, { status: 400 });
  }

  try {
    // Using AviationStack API (free tier available)
    const apiKey = process.env.AVIATIONSTACK_API_KEY;
    
    if (!apiKey) {
      return NextResponse.json({ 
        error: 'API key not configured. Please add AVIATIONSTACK_API_KEY to your environment variables.' 
      }, { status: 500 });
    }

    const response = await axios.get('http://api.aviationstack.com/v1/flights', {
      params: {
        access_key: apiKey,
        flight_iata: flightNumber,
        limit: 1
      }
    });

    const flightData = response.data.data?.[0];

    if (!flightData) {
      return NextResponse.json({ 
        error: 'Flight not found. The free tier only shows real-time flights (currently in air). Try a flight that\'s flying right now, or upgrade to Basic plan for scheduled flights.',
        suggestion: 'For testing, try flights that are currently active: AA1234, DL1234, UA1234'
      }, { status: 404 });
    }

    // Transform the API response to match our form structure
    const transformedData = {
      airline: flightData.airline?.name || '',
      flightNumber: flightData.flight?.iata || flightNumber,
      departure: {
        airport: flightData.departure?.iata || '',
        airportName: flightData.departure?.airport || '',
        city: flightData.departure?.city || '',
        scheduled: flightData.departure?.scheduled || '',
        terminal: flightData.departure?.terminal || '',
        gate: flightData.departure?.gate || ''
      },
      arrival: {
        airport: flightData.arrival?.iata || '',
        airportName: flightData.arrival?.airport || '',
        city: flightData.arrival?.city || '',
        scheduled: flightData.arrival?.scheduled || '',
        terminal: flightData.arrival?.terminal || '',
        gate: flightData.arrival?.gate || ''
      },
      status: flightData.flight_status || '',
      aircraft: flightData.aircraft?.iata || ''
    };

    return NextResponse.json(transformedData);

  } catch (error: any) {
    console.error('Flight API Error:', error.response?.data || error.message);
    
    if (error.response?.status === 401) {
      return NextResponse.json({ 
        error: 'Invalid API key. Please check your AviationStack API key.' 
      }, { status: 401 });
    }
    
    if (error.response?.status === 429) {
      return NextResponse.json({ 
        error: 'API rate limit exceeded. Please try again later.' 
      }, { status: 429 });
    }

    return NextResponse.json({ 
      error: 'Failed to fetch flight data. Please try again.' 
    }, { status: 500 });
  }
}
