import type { Talk } from '../talk';

/** TEST WORDS for the test zone. The real first zone replaces all of this. */
export const ZONE01_TALKS: Record<string, Talk> = {
  travelerHello: [
    { who: 'traveler', says: 'Oh. Somebody walks on this road. I thought it was only me and the wind.' },
    { who: 'rose', sound: 'Woof!', says: 'Hello! Hello! You smell like bread!' },
    { who: 'traveler', says: 'I had bread. Yesterday. What a clever nose.' },
    { who: 'viktor', says: 'She is right about bread. She is always right about bread.' },
    { who: 'rose', sound: 'Wuff.', says: 'It is a gift.' },
    { who: 'traveler', says: 'Do you want to know how this road works?', id: 'ask', answers: [
      { says: 'Yes, please.', goes: 'how' },
      { says: 'We know it.', goes: 'bye', sets: 'traveler-knows' },
    ] },
    { who: 'traveler', id: 'how', says: 'The light over there is a lamp. Rest beside it, and you wake up there when a fight goes wrong.' },
    { who: 'traveler', says: 'The boars do not look where they run. When one snorts, somebody should be careful.' },
    { who: 'viktor', says: 'Somebody. I see. That would be me.', goes: 'last' },
    { who: 'traveler', id: 'bye', says: 'Good. Then you know more than I do.' },
    { who: 'traveler', id: 'last', says: 'Walk safely, you two.', sets: 'traveler-met' },
  ],
  travelerAgain: [
    { who: 'traveler', says: 'You again. Good. I was starting to talk to the lamp.' },
    { who: 'rose', sound: 'Woof!', says: 'I talk to the lamp too!' },
  ],
  travelerProud: [{ who: 'traveler', says: 'Ah, the two who know everything. How is everything today?' }],
  boarsStart: [
    { who: 'traveler', says: 'I want to go home, but the boars stand on the road like they own it.' },
    { who: 'viktor', says: 'One of them snorted at me. I took it personally.' },
  ],
  boarsGoing: [{ who: 'traveler', says: 'Are they gone? I can still hear them.' }],
  boarsEnd: [
    { who: 'traveler', says: 'It is quiet. I can hear my own feet again.' },
    { who: 'rose', sound: 'Woof!', says: 'They are good feet!' },
  ],
};
