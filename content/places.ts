// OUR PLACES: the list the team fills in after walking the campus.
// Everything added here appears on the map, in search and on the Services tab.
//
// The easy way: open the app on campus, tap a building, choose "Name this building",
// then More > My places > "Copy for the team", and paste the result here.
//
// Rule: never guess. Only add what someone has seen on foot, and put the date in `checked`.
//
// What one entry looks like (the lines marked * are required):
//
//   {
//     id: "library",                     // * short, unique, never changed later
//     name: "Name on the signboard",     // *
//     category: "study",                 // * one of the groups in lib/places.ts
//     lng: 7.5372, lat: 6.3052,          // * where it is
//     source: "team",                    // *
//     buildingId: "ai/7.53720,6.30520",  //   lights the building up on the map
//     otherNames: ["nickname"],          //   what students call it
//     about: "What you can do here.",
//     floors: 2,
//     hours: "Mon to Fri, 8 am to 4 pm",
//     price: "₦100 a page",
//     entrance: [7.5371, 6.3051],        //   directions end at the door
//     checked: "2027-01-15",
//   },
import type { Place } from "@/lib/places";

export const teamPlaces: Place[] = [];
