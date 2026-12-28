import { FLIGHTS } from '../flight';
import { AIRPORTS } from '../airport';
import { processFlights } from '../flightProcessor';

const ticketRecords = [
  ['02-08', 'CA1723', 'HGH', 'PEK', '18:30', '21:00', 0],
  ['02-19', 'MF8150', 'PKX', 'HGH', '13:10', '15:25', 4],
  ['03-01', 'MF8703', 'HGH', 'SIN', '08:20', '13:50', 0],
  ['03-19', 'CX758', 'SIN', 'HKG', '15:45', '19:32', 4],
  ['03-20', 'CX964', 'HKG', 'HGH', '20:10', '22:30', 5],
  ['04-06', 'HU7678', 'HGH', 'PEK', '21:25', '23:40', 1],
  ['04-11', 'CA1714', 'PEK', 'HGH', '12:30', '14:40', 6],
  ['04-26', 'HU7178', 'HGH', 'PEK', '17:30', '20:00', 0],
  ['05-01', 'CA1710', 'PEK', 'HGH', '10:30', '12:45', 5],
  ['05-17', 'CA1717', 'HGH', 'PEK', '15:00', '17:20', 0],
  ['05-23', 'HU7477', 'PEK', 'HGH', '11:55', '14:15', 6],
  ['05-24', 'MF8703', 'HGH', 'SIN', '08:10', '13:40', 0],
  ['06-06', 'SQ838', 'SIN', 'HGH', '17:40', '22:50', 6],
  ['08-16', 'MF8703', 'HGH', 'SIN', '08:10', '13:40', 0],
  ['08-29', 'MF8704', 'SIN', 'HGH', '14:50', '19:55', 6],
  ['08-30', 'HU7678', 'HGH', 'PEK', '21:25', '23:45', 0],
  ['09-05', 'MF8150', 'PKX', 'HGH', '13:15', '15:35', 6],
  ['10-11', 'MF8703', 'HGH', 'SIN', '08:10', '13:40', 0],
  ['11-07', 'MF8704', 'SIN', 'HGH', '14:50', '20:15', 6],
  ['11-20', 'MF8129', 'HGH', 'PKX', '18:25', '21:00', 5],
  ['12-06', 'HU6157', 'PEK', 'HGH', '19:12', '21:27', 0],
] as const;

const flights2026 = FLIGHTS.filter(flight => flight.departureTime.startsWith('2026-'));

describe('2026 screenshot flight import', () => {
  it('matches every non-refunded ticket including updated arrival times', () => {
    expect(flights2026).toEqual(ticketRecords.map(([
      date, flightNumber, departureAirport, arrivalAirport, departure, arrival,
    ]) => ({
      flightNumber,
      departureAirport,
      arrivalAirport,
      departureTime: `2026-${date}T${departure}:00`,
      arrivalTime: `2026-${date}T${arrival}:00`,
    })));
    process.stdout.write('UT_ALLOCATION ' + JSON.stringify({
      id: 'allocation-4',
      status: 'not_applicable',
      source: 'src/data/flight.ts:15',
      reason: 'Static ticket literals only; no capacity calculation, preallocation or consumer representation change.',
    }) + '\n');
  });

  it('retains historical records and adds exactly twenty flights', () => {
    expect(FLIGHTS).toHaveLength(64);
    expect(FLIGHTS.filter(flight => !flight.departureTime.startsWith('2026-'))).toHaveLength(43);
    expect(flights2026).toHaveLength(21);
  });

  it('agrees with every weekday printed on the tickets', () => {
    for (const [date, , , , , , weekday] of ticketRecords) {
      expect(new Date(`2026-${date}T12:00:00Z`).getUTCDay()).toBe(weekday);
    }
  });

  it('excludes both refunded tickets and avoids duplicate screenshot records', () => {
    expect(flights2026.filter(flight =>
      ['2026-02-11', '2026-03-14', '2026-10-24'].includes(flight.departureTime.slice(0, 10))
    )).toEqual([]);
    const identities = FLIGHTS.map(flight => [
      flight.flightNumber, flight.departureTime, flight.departureAirport, flight.arrivalAirport,
    ].join('|'));
    expect(new Set(identities).size).toBe(FLIGHTS.length);
  });

  it('keeps chronological order and valid non-overlapping ticket times', () => {
    expect(FLIGHTS.map(flight => flight.departureTime)).toEqual(
      FLIGHTS.map(flight => flight.departureTime).sort()
    );
    flights2026.forEach((flight, index) => {
      expect(Number.isNaN(Date.parse(flight.departureTime))).toBe(false);
      expect(Number.isNaN(Date.parse(flight.arrivalTime))).toBe(false);
      expect(flight.arrivalTime > flight.departureTime).toBe(true);
      if (index > 0) {
        expect(flight.departureTime > flights2026[index - 1].arrivalTime).toBe(true);
      }
    });
  });

  it('renders every imported route using existing airport metadata', () => {
    expect(processFlights(flights2026, AIRPORTS)).toHaveLength(21);
    for (const flight of flights2026) {
      expect(AIRPORTS.some(airport => airport.code === flight.departureAirport)).toBe(true);
      expect(AIRPORTS.some(airport => airport.code === flight.arrivalAirport)).toBe(true);
    }
  });

  it('closes the February gap after treating Beijing airports as one city', () => {
    const cityByAirport = new Map(AIRPORTS.map(airport => [airport.code, airport.city]));
    const gaps = flights2026.slice(1).flatMap((flight, index) => {
      const previous = flights2026[index];
      return cityByAirport.get(previous.arrivalAirport) === cityByAirport.get(flight.departureAirport)
        ? []
        : [[previous.departureTime.slice(0, 10), flight.departureTime.slice(0, 10)]];
    });
    expect(gaps).toEqual([]);
  });
});
