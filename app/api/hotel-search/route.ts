import { NextRequest, NextResponse } from 'next/server';

// Mock hotel suggestions for demonstration when API key is invalid
function getMockHotelSuggestions(query: string) {
  const mockHotels = [
    { name: 'Marriott International', address: '10400 Fernwood Rd, Bethesda, MD 20817', type: 'hotel' },
    { name: 'Marriott Marquis New York', address: '1535 Broadway, New York, NY 10036', type: 'hotel' },
    { name: 'Marriott San Francisco', address: '55 4th St, San Francisco, CA 94103', type: 'hotel' },
    { name: 'Hilton Hotels & Resorts', address: '7930 Jones Branch Dr, McLean, VA 22102', type: 'hotel' },
    { name: 'Hilton New York Midtown', address: '1335 6th Ave, New York, NY 10019', type: 'hotel' },
    { name: 'Hilton San Francisco Union Square', address: '333 O\'Farrell St, San Francisco, CA 94102', type: 'hotel' },
    { name: 'Hyatt Hotels Corporation', address: '150 N Riverside Plaza, Chicago, IL 60606', type: 'hotel' },
    { name: 'Hyatt Regency New York', address: '125 E 42nd St, New York, NY 10017', type: 'hotel' },
    { name: 'Hyatt Regency San Francisco', address: '5 Embarcadero Center, San Francisco, CA 94111', type: 'hotel' },
    { name: 'InterContinental Hotels', address: '1 Harbour Dr, Boston, MA 02210', type: 'hotel' },
    { name: 'Four Seasons Hotel', address: '57 E 57th St, New York, NY 10022', type: 'hotel' },
    { name: 'Ritz-Carlton', address: '50 Central Park S, New York, NY 10019', type: 'hotel' }
  ];

  const queryLower = query.toLowerCase();
  return mockHotels.filter(hotel => 
    hotel.name.toLowerCase().includes(queryLower) ||
    hotel.address.toLowerCase().includes(queryLower)
  ).slice(0, 5); // Return max 5 suggestions
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const query = searchParams.get('q');

  if (!query || query.length < 2) {
    return NextResponse.json({ suggestions: [] });
  }

  try {
    const apiKey = process.env.SERPAPI_API_KEY;
    
    if (!apiKey) {
      console.error('SerpApi key not configured');
      return NextResponse.json({ 
        error: 'SerpApi key not configured. Please add SERPAPI_API_KEY to your environment variables.' 
      }, { status: 500 });
    }

    console.log('Searching for hotels with query:', query);
    console.log('Using API key:', apiKey.substring(0, 10) + '...');

    // Using SerpApi Google Hotels Autocomplete
    const apiUrl = `https://serpapi.com/search?engine=google_hotels_autocomplete&q=${encodeURIComponent(query)}&api_key=${apiKey}&gl=us&hl=en`;

    console.log('Making request to:', apiUrl.replace(apiKey, 'API_KEY_HIDDEN'));

    const response = await fetch(apiUrl);
    const data = await response.json();

    console.log('SerpApi response status:', response.status);
    console.log('SerpApi response data:', JSON.stringify(data, null, 2));

    if (!response.ok) {
      console.error('SerpApi API error:', data);
      
      // If API key is invalid, provide mock data for demonstration
      if (data.error && data.error.includes('Invalid API key')) {
        console.log('Using mock hotel data due to invalid API key');
        const mockSuggestions = getMockHotelSuggestions(query);
        return NextResponse.json({ suggestions: mockSuggestions });
      }
      
      return NextResponse.json({ 
        error: `SerpApi error: ${data.error || 'Unknown error'}`,
        details: data
      }, { status: 500 });
    }

    // Extract hotel suggestions from the response
    const suggestions = data.suggestions?.map((suggestion: any) => ({
      name: suggestion.value || suggestion.title,
      address: suggestion.address || '',
      type: suggestion.type || 'hotel'
    })) || [];

    console.log('Processed suggestions:', suggestions);

    return NextResponse.json({ suggestions });

  } catch (error: any) {
    console.error('Hotel search error:', error);
    
    return NextResponse.json({ 
      error: 'Failed to fetch hotel suggestions. Please try again.',
      details: error.message
    }, { status: 500 });
  }
}
