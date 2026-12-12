// Library hours are Monday to Friday, 8:00 AM to 6:00 PM, Asia/Manila time.
export function openStatus(): { open: boolean; text: string } {
  const now = new Date(new Date().toLocaleString('en-US', { timeZone: 'Asia/Manila' }));
  const day = now.getDay(), mins = now.getHours() * 60 + now.getMinutes();
  const weekday = day >= 1 && day <= 5;
  if (weekday && mins >= 480 && mins < 1080) return { open: true, text: 'Open now · closes at 6:00 PM' };
  const next = weekday && mins < 480 ? 'today' : day === 5 || day === 6 ? 'Monday' : 'tomorrow';
  return { open: false, text: `Closed now · opens ${next} at 8:00 AM` };
}
