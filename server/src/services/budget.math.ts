// The model only suggests a nightly room rate. Nights, rooms and totals are
// plain arithmetic, so they are calculated here instead of by the model.

const MIN_ROOM_RATE = { Budget: 600, Comfortable: 1500, Luxury: 4000 } as const;

export const accommodationPerNight = (
  suggestedRate: number,
  travellers: number,
  style: keyof typeof MIN_ROOM_RATE
) => {
  const rooms = Math.ceil(travellers / 2);
  return rooms * Math.max(Math.round(suggestedRate), MIN_ROOM_RATE[style]);
};
