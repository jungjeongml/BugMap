type DevicePosition = { longitude: number; latitude: number };
type LocationResult = DevicePosition | 'denied' | 'unavailable';

export async function requestCurrentPosition(
  requestPermission: () => Promise<{ granted: boolean }>,
  getPosition: () => Promise<{ coords: DevicePosition }>,
): Promise<LocationResult> {
  try {
    if (!(await requestPermission()).granted) return 'denied';
    const { coords: { longitude, latitude } } = await getPosition();
    return { longitude, latitude };
  } catch {
    return 'unavailable';
  }
}

export async function requestBrowserPosition(geolocation: Geolocation | undefined): Promise<LocationResult> {
  if (!geolocation) return 'unavailable';
  try {
    return await new Promise<LocationResult>(resolve => {
      geolocation.getCurrentPosition(
        ({ coords: { longitude, latitude } }) => resolve({ longitude, latitude }),
        error => resolve(error.code === 1 ? 'denied' : 'unavailable'),
        { maximumAge: 0, timeout: 15_000 },
      );
    });
  } catch {
    return 'unavailable';
  }
}
