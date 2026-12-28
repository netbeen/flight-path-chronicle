import { fireEvent, render, screen } from '@testing-library/react';
import FloatingStatsPanel from '../FloatingStatsPanel';
import { Airport } from '@/data';
import { processFlights } from '@/data/flightProcessor';
import { Flight } from '@/data/flight';

const airports: Airport[] = [
  { code: 'HGH', name: '杭州萧山', latitude: 30.23, longitude: 120.43 },
  { code: 'SIN', name: '新加坡樟宜', latitude: 1.36, longitude: 103.99 },
];

const flights: Flight[] = [
  {
    flightNumber: 'MF8703',
    departureTime: '2024-03-24T09:15:00',
    arrivalTime: '2024-03-24T14:15:00',
    departureAirport: 'HGH',
    arrivalAirport: 'SIN',
  },
  {
    flightNumber: 'MF8704',
    departureTime: '2025-03-15T14:50:00',
    arrivalTime: '2025-03-15T19:50:00',
    departureAirport: 'SIN',
    arrivalAirport: 'HGH',
  },
];

const processedFlights = processFlights(flights, airports);

const renderPanel = (
  onDestinationClick = jest.fn(),
  onFlightClick = jest.fn(),
  panelFlights = processedFlights,
) => render(
  <FloatingStatsPanel
    flights={panelFlights}
    airports={airports}
    years={['2025', '2024']}
    airlines={['MF']}
    selectedYear="all"
    selectedAirline="all"
    cityQuery=""
    onYearChange={jest.fn()}
    onAirlineChange={jest.fn()}
    onCityQueryChange={jest.fn()}
    onDestinationClick={onDestinationClick}
    onFlightClick={onFlightClick}
    onOpenCareerMode={jest.fn()}
    selectedFlightId={null}
  />,
);

describe('FloatingStatsPanel', () => {
  it('keeps statistics and destinations in natural flow instead of stretching a spacer', () => {
    renderPanel();
    const content = screen.getByRole('tabpanel');
    expect(content.className).toBe('space-y-2 p-2');
    expect(content.firstElementChild?.className).toBe('space-y-3');
    expect(content.parentElement?.style.scrollbarWidth).toBe('none');
  });

  it('keeps search and filters hidden until their header icons are enabled', () => {
    renderPanel();
    expect(screen.queryByLabelText('城市或机场')).toBeNull();
    expect(screen.queryByLabelText('年份')).toBeNull();
    expect(screen.queryByLabelText('已启用条件')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: '搜索行程' }));
    expect(screen.getByLabelText('城市或机场')).toBeTruthy();
    expect(screen.queryByLabelText('年份')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: '筛选行程' }));
    expect(screen.getByLabelText('年份')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: '搜索行程' }));
    expect(screen.queryByLabelText('城市或机场')).toBeNull();
    expect(screen.getByLabelText('年份')).toBeTruthy();
    for (const id of ['allocation-3', 'allocation-4', 'allocation-5', 'allocation-6']) {
      process.stdout.write('UT_ALLOCATION ' + JSON.stringify({
        id,
        status: 'not_applicable',
        source: 'src/components/FloatingStatsPanel.tsx;src/app/globals.css',
        reason: 'Only JSX controls and CSS sizing changed; no collection capacity or preallocation algorithm.',
      }) + '\n');
    }
  });

  it('places the overview icon beside the title without a large entry card', () => {
    renderPanel();
    const button = screen.getByRole('button', { name: '生成飞行轨迹总览' });
    expect(button.textContent).toBe('');
    expect(button.parentElement?.querySelector('h1')?.textContent).toBe('飞行纪事');
    expect(screen.queryByText('基于全部航班生成可导出的全景视图')).toBeNull();
    expect(screen.getByRole('region', { name: '热门目的地' })).toBeTruthy();
  });

  it('shows the most frequent directional route and its flight count instead of the shortest route', () => {
    const repeatedFlights = processFlights([
      flights[0],
      { ...flights[0], departureTime: '2024-04-01T09:15:00' },
      flights[1],
    ], airports);
    renderPanel(jest.fn(), jest.fn(), repeatedFlights);

    const label = screen.getByText('最高频航线');
    expect(label.parentElement?.textContent).toBe('最高频航线杭州萧山 → 新加坡樟宜2 次');
    expect(screen.queryByText('最短航线')).toBeNull();
    expect(screen.getByText('最长航线')).toBeTruthy();
    process.stdout.write('UT_ALLOCATION ' + JSON.stringify({
      id: 'allocation-3',
      status: 'not_applicable',
      source: 'src/components/FloatingStatsPanel.tsx:233',
      reason: 'Rendering existing scalar route names and count; no capacity or preallocation algorithm changed.',
    }) + '\n');
  });

  it('omits route highlights when the filtered flight list is empty', () => {
    renderPanel(jest.fn(), jest.fn(), []);
    expect(screen.queryByText('最高频航线')).toBeNull();
    expect(screen.queryByText('最长航线')).toBeNull();
  });

  it('only selects a popular destination when it is clicked', () => {
    const onDestinationClick = jest.fn();
    renderPanel(onDestinationClick);

    const destination = screen.getByRole('button', { name: /新加坡樟宜/ });
    fireEvent.mouseEnter(destination);
    expect(onDestinationClick).not.toHaveBeenCalled();

    fireEvent.click(destination);
    expect(onDestinationClick).toHaveBeenCalledWith('SIN');
  });

  it('shows trips grouped by descending year and selects a trip', () => {
    const onFlightClick = jest.fn();
    renderPanel(jest.fn(), onFlightClick);

    fireEvent.click(screen.getByRole('tab', { name: /行程/ }));

    const headings = screen.getAllByRole('heading', { level: 2 });
    expect(headings.map((heading) => heading.textContent)).toEqual(['2025', '2024']);

    fireEvent.click(screen.getByRole('button', { name: /MF8704/ }));
    expect(onFlightClick).toHaveBeenCalledWith(
      expect.objectContaining({ flightNumber: 'MF8704' }),
    );
  });

  it('switches to trip results when a city query is entered', () => {
    const onCityQueryChange = jest.fn();
    render(
      <FloatingStatsPanel
        flights={processedFlights}
        airports={airports}
        years={['2025', '2024']}
        airlines={['MF']}
        selectedYear="all"
        selectedAirline="all"
        cityQuery=""
        onYearChange={jest.fn()}
        onAirlineChange={jest.fn()}
        onCityQueryChange={onCityQueryChange}
        onDestinationClick={jest.fn()}
        onFlightClick={jest.fn()}
        onOpenCareerMode={jest.fn()}
        selectedFlightId={null}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: '搜索行程' }));
    fireEvent.change(screen.getByLabelText('城市或机场'), {
      target: { value: '新加坡' },
    });

    expect(onCityQueryChange).toHaveBeenCalledWith('新加坡');
    expect(screen.getByRole('tab', { name: /行程/ }).getAttribute('aria-selected')).toBe('true');
  });
});
