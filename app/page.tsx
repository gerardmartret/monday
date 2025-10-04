'use client';

import { useState, useCallback, useEffect } from 'react';

interface RoadshowLocation {
  id: string;
  address: string;
  time: string;
}

interface FlightData {
  airline: string;
  flightNumber: string;
  departure: {
    airport: string;
    airportName: string;
    city: string;
    scheduled: string;
    terminal: string;
    gate: string;
  };
  arrival: {
    airport: string;
    airportName: string;
    city: string;
    scheduled: string;
    terminal: string;
    gate: string;
  };
  status: string;
  aircraft: string;
}

interface HotelSuggestion {
  name: string;
  address: string;
  type: string;
}

export default function MyRoadshow() {
  const [flightInfo, setFlightInfo] = useState({
    inbound: {
      airline: '',
      flightNumber: '',
      departure: '',
      arrival: '',
      date: '',
      time: ''
    },
    outbound: {
      airline: '',
      flightNumber: '',
      departure: '',
      arrival: '',
      date: '',
      time: ''
    }
  });

  const [hotelAddress, setHotelAddress] = useState('');
  const [roadshowLocations, setRoadshowLocations] = useState<RoadshowLocation[]>([
    { id: '1', address: '', time: '' }
  ]);
  const [loading, setLoading] = useState<{ inbound: boolean; outbound: boolean }>({
    inbound: false,
    outbound: false
  });
  const [error, setError] = useState<{ inbound: string; outbound: string }>({
    inbound: '',
    outbound: ''
  });
  const [flightSearched, setFlightSearched] = useState<{ inbound: boolean; outbound: boolean }>({
    inbound: false,
    outbound: false
  });
  const [hotelSuggestions, setHotelSuggestions] = useState<HotelSuggestion[]>([]);
  const [showHotelSuggestions, setShowHotelSuggestions] = useState(false);
  const [hotelSearchLoading, setHotelSearchLoading] = useState(false);

  const addRoadshowLocation = () => {
    const newId = (roadshowLocations.length + 1).toString();
    setRoadshowLocations([...roadshowLocations, { id: newId, address: '', time: '' }]);
  };

  const removeRoadshowLocation = (id: string) => {
    if (roadshowLocations.length > 1) {
      setRoadshowLocations(roadshowLocations.filter(location => location.id !== id));
    }
  };

  const updateRoadshowLocation = (id: string, field: 'address' | 'time', value: string) => {
    setRoadshowLocations(roadshowLocations.map(location => 
      location.id === id ? { ...location, [field]: value } : location
    ));
  };

  const fetchFlightData = async (flightNumber: string, flightType: 'inbound' | 'outbound') => {
    if (!flightNumber.trim()) return;

    setLoading(prev => ({ ...prev, [flightType]: true }));
    setError(prev => ({ ...prev, [flightType]: '' }));

    try {
      console.log(`Fetching flight data for: ${flightNumber}`);
      const response = await fetch(`/api/flight?flightNumber=${encodeURIComponent(flightNumber)}`);
      const data = await response.json();
      
      console.log('API Response Status:', response.status);
      console.log('API Response Data:', data);

      if (!response.ok) {
        console.error('API Error Response:', data);
        throw new Error(data.error || 'Failed to fetch flight data');
      }

      // Parse the scheduled time to extract date and time
      const departureTime = new Date(data.departure.scheduled);
      const arrivalTime = new Date(data.arrival.scheduled);

      const flightData = {
        airline: data.airline,
        flightNumber: data.flightNumber,
        departure: data.departure.airport,
        arrival: data.arrival.airport,
        date: departureTime.toISOString().split('T')[0],
        time: departureTime.toTimeString().slice(0, 5)
      };

      console.log('Processed flight data:', flightData);

      setFlightInfo(prev => ({
        ...prev,
        [flightType]: flightData
      }));

      // Mark this flight as successfully searched
      setFlightSearched(prev => ({ ...prev, [flightType]: true }));

    } catch (err: any) {
      console.error('Flight fetch error:', err);
      setError(prev => ({ ...prev, [flightType]: err.message }));
      setFlightSearched(prev => ({ ...prev, [flightType]: false }));
    } finally {
      setLoading(prev => ({ ...prev, [flightType]: false }));
    }
  };

  const searchHotels = useCallback(async (query: string) => {
    if (query.length < 2) {
      setHotelSuggestions([]);
      setShowHotelSuggestions(false);
      return;
    }

    setHotelSearchLoading(true);
    try {
      const response = await fetch(`/api/hotel-search?q=${encodeURIComponent(query)}`);
      const data = await response.json();
      
      if (response.ok) {
        setHotelSuggestions(data.suggestions || []);
        setShowHotelSuggestions(true);
      } else {
        console.error('Hotel search error:', data.error);
        setHotelSuggestions([]);
        setShowHotelSuggestions(false);
      }
    } catch (error) {
      console.error('Hotel search error:', error);
      setHotelSuggestions([]);
      setShowHotelSuggestions(false);
    } finally {
      setHotelSearchLoading(false);
    }
  }, []);

  const selectHotel = (hotel: HotelSuggestion) => {
    // Combine hotel name and address for display
    const fullHotelInfo = hotel.address ? `${hotel.name} - ${hotel.address}` : hotel.name;
    setHotelAddress(fullHotelInfo);
    setShowHotelSuggestions(false);
    setHotelSuggestions([]);
  };

  // Debounced hotel search
  useEffect(() => {
    const timeoutId = setTimeout(() => {
      if (hotelAddress.length >= 2) {
        searchHotels(hotelAddress);
      } else {
        setHotelSuggestions([]);
        setShowHotelSuggestions(false);
      }
    }, 300);

    return () => clearTimeout(timeoutId);
  }, [hotelAddress, searchHotels]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    console.log('Travel Information:', { flightInfo, hotelAddress, roadshowLocations });
    // Here you would typically send the data to your backend
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50 py-8 px-4">
      <div className="max-w-4xl mx-auto">
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-slate-800 mb-2">My Roadshow</h1>
          <p className="text-lg text-slate-600">Your ultra-simple travel companion for executive assistants</p>
        </div>

        <form onSubmit={handleSubmit} className="bg-white rounded-lg shadow-lg p-8">
          {/* Flight Information */}
          <div className="mb-8">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-2xl font-semibold text-slate-800">Flight Information</h2>
              <div className="text-xs bg-amber-50 text-amber-700 px-3 py-2 rounded-lg border border-amber-200">
                <p className="font-medium">⚠️ Free Tier Limitation</p>
                <p>Only shows flights currently in the air</p>
              </div>
            </div>
            
            {/* Inbound Flight */}
            <div className="mb-6">
              <div className="flex justify-between items-center mb-4">
                <h3 className="text-lg font-medium text-slate-700">Inbound Flight</h3>
                <div className="text-xs text-gray-500 bg-blue-50 px-2 py-1 rounded">
                  ✈️ Real-time flights only (free tier)
                </div>
              </div>
              
              {/* Flight Search Section */}
              <div className="mb-4 p-4 bg-slate-50 rounded-lg">
                <div className="flex gap-3 items-end">
                  <div className="flex-1">
                    <label className="block text-sm font-medium text-slate-600 mb-2">Flight Number</label>
                    <input
                      type="text"
                      value={flightInfo.inbound.flightNumber}
                      onChange={(e) => setFlightInfo({
                        ...flightInfo,
                        inbound: { ...flightInfo.inbound, flightNumber: e.target.value }
                      })}
                      className="w-full px-3 py-2 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 text-slate-900"
                      placeholder="e.g., AA1234"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      if (flightInfo.inbound.flightNumber.trim()) {
                        fetchFlightData(flightInfo.inbound.flightNumber.trim().toUpperCase(), 'inbound');
                      }
                    }}
                    disabled={loading.inbound || !flightInfo.inbound.flightNumber.trim()}
                    className="px-6 py-2 bg-blue-500 text-white rounded-md hover:bg-blue-600 disabled:bg-gray-300 disabled:cursor-not-allowed transition-colors"
                  >
                    {loading.inbound ? (
                      <div className="flex items-center gap-2">
                        <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                        Searching...
                      </div>
                    ) : (
                      'Search Flight'
                    )}
                  </button>
                </div>
                
                {error.inbound && (
                  <div className="text-red-500 text-sm mt-3">
                    <p>{error.inbound}</p>
                    <div className="text-xs text-gray-500 mt-1 p-2 bg-yellow-50 rounded border-l-2 border-yellow-400">
                      <p className="font-medium">💡 Free Tier Limitation:</p>
                      <p>Only shows flights currently in the air. For scheduled flights, you need a paid plan.</p>
                      <p className="mt-1">Try flights that are flying right now!</p>
                    </div>
                  </div>
                )}
              </div>

              {/* Flight Details Section - Only show after successful search */}
              {flightSearched.inbound && (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 p-4 bg-green-50 rounded-lg border border-green-200">
                  <div>
                    <label className="block text-sm font-medium text-slate-600 mb-2">Airline</label>
                    <input
                      type="text"
                      value={flightInfo.inbound.airline}
                      onChange={(e) => setFlightInfo({
                        ...flightInfo,
                        inbound: { ...flightInfo.inbound, airline: e.target.value }
                      })}
                      className="w-full px-3 py-2 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 text-slate-900"
                      placeholder="e.g., American Airlines"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-600 mb-2">Date</label>
                    <input
                      type="date"
                      value={flightInfo.inbound.date}
                      onChange={(e) => setFlightInfo({
                        ...flightInfo,
                        inbound: { ...flightInfo.inbound, date: e.target.value }
                      })}
                      className="w-full px-3 py-2 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 text-slate-900"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-600 mb-2">Time</label>
                    <input
                      type="time"
                      value={flightInfo.inbound.time}
                      onChange={(e) => setFlightInfo({
                        ...flightInfo,
                        inbound: { ...flightInfo.inbound, time: e.target.value }
                      })}
                      className="w-full px-3 py-2 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 text-slate-900"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-600 mb-2">Departure</label>
                    <input
                      type="text"
                      value={flightInfo.inbound.departure}
                      onChange={(e) => setFlightInfo({
                        ...flightInfo,
                        inbound: { ...flightInfo.inbound, departure: e.target.value }
                      })}
                      className="w-full px-3 py-2 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 text-slate-900"
                      placeholder="e.g., LAX"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-600 mb-2">Arrival</label>
                    <input
                      type="text"
                      value={flightInfo.inbound.arrival}
                      onChange={(e) => setFlightInfo({
                        ...flightInfo,
                        inbound: { ...flightInfo.inbound, arrival: e.target.value }
                      })}
                      className="w-full px-3 py-2 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 text-slate-900"
                      placeholder="e.g., JFK"
                    />
                  </div>
                  <div className="flex items-end">
                    <button
                      type="button"
                      onClick={() => {
                        setFlightSearched(prev => ({ ...prev, inbound: false }));
                        setError(prev => ({ ...prev, inbound: '' }));
                      }}
                      className="px-4 py-2 text-sm text-gray-600 hover:text-gray-800 border border-gray-300 rounded-md hover:bg-gray-50 transition-colors"
                    >
                      Search Again
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Outbound Flight */}
            <div>
              <div className="flex justify-between items-center mb-4">
                <h3 className="text-lg font-medium text-slate-700">Outbound Flight</h3>
                <div className="text-xs text-gray-500 bg-blue-50 px-2 py-1 rounded">
                  ✈️ Real-time flights only (free tier)
                </div>
              </div>
              
              {/* Flight Search Section */}
              <div className="mb-4 p-4 bg-slate-50 rounded-lg">
                <div className="flex gap-3 items-end">
                  <div className="flex-1">
                    <label className="block text-sm font-medium text-slate-600 mb-2">Flight Number</label>
                    <input
                      type="text"
                      value={flightInfo.outbound.flightNumber}
                      onChange={(e) => setFlightInfo({
                        ...flightInfo,
                        outbound: { ...flightInfo.outbound, flightNumber: e.target.value }
                      })}
                      className="w-full px-3 py-2 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 text-slate-900"
                      placeholder="e.g., DL5678"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      if (flightInfo.outbound.flightNumber.trim()) {
                        fetchFlightData(flightInfo.outbound.flightNumber.trim().toUpperCase(), 'outbound');
                      }
                    }}
                    disabled={loading.outbound || !flightInfo.outbound.flightNumber.trim()}
                    className="px-6 py-2 bg-blue-500 text-white rounded-md hover:bg-blue-600 disabled:bg-gray-300 disabled:cursor-not-allowed transition-colors"
                  >
                    {loading.outbound ? (
                      <div className="flex items-center gap-2">
                        <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                        Searching...
                      </div>
                    ) : (
                      'Search Flight'
                    )}
                  </button>
                </div>
                
                {error.outbound && (
                  <div className="text-red-500 text-sm mt-3">
                    <p>{error.outbound}</p>
                    <div className="text-xs text-gray-500 mt-1 p-2 bg-yellow-50 rounded border-l-2 border-yellow-400">
                      <p className="font-medium">💡 Free Tier Limitation:</p>
                      <p>Only shows flights currently in the air. For scheduled flights, you need a paid plan.</p>
                      <p className="mt-1">Try flights that are flying right now!</p>
                    </div>
                  </div>
                )}
              </div>

              {/* Flight Details Section - Only show after successful search */}
              {flightSearched.outbound && (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 p-4 bg-green-50 rounded-lg border border-green-200">
                  <div>
                    <label className="block text-sm font-medium text-slate-600 mb-2">Airline</label>
                    <input
                      type="text"
                      value={flightInfo.outbound.airline}
                      onChange={(e) => setFlightInfo({
                        ...flightInfo,
                        outbound: { ...flightInfo.outbound, airline: e.target.value }
                      })}
                      className="w-full px-3 py-2 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 text-slate-900"
                      placeholder="e.g., Delta"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-600 mb-2">Date</label>
                    <input
                      type="date"
                      value={flightInfo.outbound.date}
                      onChange={(e) => setFlightInfo({
                        ...flightInfo,
                        outbound: { ...flightInfo.outbound, date: e.target.value }
                      })}
                      className="w-full px-3 py-2 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 text-slate-900"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-600 mb-2">Time</label>
                    <input
                      type="time"
                      value={flightInfo.outbound.time}
                      onChange={(e) => setFlightInfo({
                        ...flightInfo,
                        outbound: { ...flightInfo.outbound, time: e.target.value }
                      })}
                      className="w-full px-3 py-2 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 text-slate-900"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-600 mb-2">Departure</label>
                    <input
                      type="text"
                      value={flightInfo.outbound.departure}
                      onChange={(e) => setFlightInfo({
                        ...flightInfo,
                        outbound: { ...flightInfo.outbound, departure: e.target.value }
                      })}
                      className="w-full px-3 py-2 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 text-slate-900"
                      placeholder="e.g., JFK"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-600 mb-2">Arrival</label>
                    <input
                      type="text"
                      value={flightInfo.outbound.arrival}
                      onChange={(e) => setFlightInfo({
                        ...flightInfo,
                        outbound: { ...flightInfo.outbound, arrival: e.target.value }
                      })}
                      className="w-full px-3 py-2 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 text-slate-900"
                      placeholder="e.g., LAX"
                    />
                  </div>
                  <div className="flex items-end">
                    <button
                      type="button"
                      onClick={() => {
                        setFlightSearched(prev => ({ ...prev, outbound: false }));
                        setError(prev => ({ ...prev, outbound: '' }));
                      }}
                      className="px-4 py-2 text-sm text-gray-600 hover:text-gray-800 border border-gray-300 rounded-md hover:bg-gray-50 transition-colors"
                    >
                      Search Again
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Hotel Information */}
          <div className="mb-8">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-2xl font-semibold text-slate-800">Hotel Information</h2>
              <div className="text-xs bg-amber-50 text-amber-700 px-3 py-2 rounded-lg border border-amber-200">
                <p className="font-medium">🏨 Demo Mode</p>
                <p>Using sample hotel data</p>
              </div>
            </div>
            <div className="relative">
              <label className="block text-sm font-medium text-slate-600 mb-2">Hotel Name</label>
              <div className="relative">
                <input
                  type="text"
                  value={hotelAddress}
                  onChange={(e) => setHotelAddress(e.target.value)}
                  onFocus={() => {
                    if (hotelSuggestions.length > 0) {
                      setShowHotelSuggestions(true);
                    }
                  }}
                  onBlur={() => {
                    // Delay hiding suggestions to allow clicking on them
                    setTimeout(() => setShowHotelSuggestions(false), 200);
                  }}
                  className="w-full px-3 py-2 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 text-slate-900"
                  placeholder="Start typing hotel name..."
                />
                {hotelSearchLoading && (
                  <div className="absolute right-3 top-1/2 transform -translate-y-1/2">
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-500"></div>
                  </div>
                )}
              </div>
              
              {/* Hotel Suggestions Dropdown */}
              {showHotelSuggestions && hotelSuggestions.length > 0 && (
                <div className="absolute z-10 w-full mt-1 bg-white border border-slate-300 rounded-md shadow-lg max-h-60 overflow-y-auto">
                  {hotelSuggestions.map((hotel, index) => (
                    <div
                      key={index}
                      onClick={() => selectHotel(hotel)}
                      className="px-4 py-3 hover:bg-blue-50 cursor-pointer border-b border-slate-100 last:border-b-0"
                    >
                      <div className="font-medium text-slate-900">{hotel.name}</div>
                      {hotel.address && (
                        <div className="text-sm text-slate-500">{hotel.address}</div>
                      )}
                    </div>
                  ))}
                </div>
              )}
              
              {showHotelSuggestions && hotelSuggestions.length === 0 && hotelAddress.length >= 2 && !hotelSearchLoading && (
                <div className="absolute z-10 w-full mt-1 bg-white border border-slate-300 rounded-md shadow-lg p-4 text-center text-slate-500">
                  No hotels found. Try a different search term.
                </div>
              )}
            </div>
          </div>

          {/* Roadshow Locations */}
          <div className="mb-8">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-2xl font-semibold text-slate-800">Roadshow Locations</h2>
              <button
                type="button"
                onClick={addRoadshowLocation}
                className="bg-blue-500 text-white px-4 py-2 rounded-md hover:bg-blue-600 transition-colors"
              >
                Add Location
              </button>
        </div>
            
            <div className="space-y-4">
              {roadshowLocations.map((location, index) => (
                <div key={location.id} className="border border-slate-200 rounded-lg p-4">
                  <div className="flex justify-between items-center mb-4">
                    <h3 className="text-lg font-medium text-slate-700">Location {index + 1}</h3>
                    {roadshowLocations.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeRoadshowLocation(location.id)}
                        className="text-red-500 hover:text-red-700 text-sm"
                      >
                        Remove
                      </button>
                    )}
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-slate-600 mb-2">Address</label>
                      <input
                        type="text"
                        value={location.address}
                        onChange={(e) => updateRoadshowLocation(location.id, 'address', e.target.value)}
                        className="w-full px-3 py-2 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 text-slate-900"
                        placeholder="e.g., 456 Business Ave, Suite 100, San Francisco, CA"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-slate-600 mb-2">Scheduled Time</label>
                      <input
                        type="datetime-local"
                        value={location.time}
                        onChange={(e) => updateRoadshowLocation(location.id, 'time', e.target.value)}
                        className="w-full px-3 py-2 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 text-slate-900"
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Submit Button */}
          <div className="text-center">
            <button
              type="submit"
              className="bg-green-500 text-white px-8 py-3 rounded-lg text-lg font-medium hover:bg-green-600 transition-colors"
            >
              Create Travel Plan
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
