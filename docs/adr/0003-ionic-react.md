# Use Ionic React for the UI layer

The app is used almost only on phones and should feel native: swipe actions on list items, sheets
dismissed by dragging, iOS-style navigation. Ionic React ships these gestures built in, has a
faithful iOS look, and is maintained by a company, so we use it instead of shadcn/Radix components
plus vaul (unmaintained, #1). Framework7 had a more modern iOS look but essentially one
maintainer; Konsta UI has the look without the gestures; hand-building each gesture on Base UI and
Motion was the remaining option, and Expo/React Native means app-store distribution for a two-person
household.

## Consequences

- TanStack Router is removed. The app has a single page, so there is no router for now; a second
  page brings in React Router 7 with `@ionic/react-router` (Ionic 9.1+), which Ionic's page
  transitions and swipe-back require.
- shadcn/Radix components and vaul are removed; TanStack Query and TanStack Form stay.
- Tailwind is removed too: Ionic's CSS utilities, CSS variables and a little plain CSS cover this
  app's styling, and one styling system avoids conflicts with Tailwind's preflight reset.
- The app follows the current iOS 26 design language (e.g. floating buttons); check Apple's current
  conventions before citing an older one.
- The iOS look is forced on every platform (`setupIonicReact({ mode: 'ios' })`), so Android and
  desktop look the same as iPhone.
