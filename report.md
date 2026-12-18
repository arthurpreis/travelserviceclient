The application contain three pages: main, travel and booking. In the main screen you can select which one to open. Each service screen shows the abbreviated list of elements received from the server. Clicking one element shows all the information on a panel on the side. The same panel is where the user can toggle an edit mode and alter the information.
Search, filter and sort is kept in a toolbar at the top of the page, together with a button to add a new entry.
Delete asks confirmation. All actions produce a message toast as user feedback. There is some client-side input validation.
I think I made a big architecture mistake when I chose to show the details panel in the same page as the list and with a toggle edit mode, and then it became to late to go back. So some of the features related to URL querying are missing.
If I were to redo this project, I think I'd spend the first day drawing diagrams instead of jumping straight into the code.
Tale as old as time: now that the project is concluded I think I understand the specifications.

# Milestone 1

- [X] Travels load and display all required overview fields.
- [X] Search, status filter and sorting operate on backend data.
- [?] Selecting a Travel opens its own detail screen; related Customer and Agency names appear when available. _(not a separate screen, but a details panel that works)_
- [ ] Back, direct URLs, refresh and failed loads work correctly.

# Milestone 2
- [ ] A valid Travel can be created through the form and opened through its detail URL.
- [X] Missing values, reversed dates and invalid prices produce clear feedback.
- [X] Confirm sends a PATCH and the status survives reload.
- [X] Deletion asks for confirmation, handles failures, and returns to the overview on success.
- [X] Failed POSTs do not leave hidden pending records that interfere with the next attempt. 

# Milestone 3

After implementing everything to the travels page, I used AI to copy all the features into the bookings page. So they are just two separate CRUD services. Features that require the data expanded to a related table were not yet implemented.

- [ ] Each Travel displays only its own Bookings. _(I'd need more time to implement this feature)_
- [ ] A new Booking has the correct travel_ID and persists after reload. _(same)_
- [X] Booking amount and status can be edited; deletion requires confirmation.
- [X] Invalid amounts and rejected writes produce useful feedback.
- [ ] The user remains on the correct Travel while managing reservations. _(same)_

# Milestone 4

I'm not sure if I understood `$patch` and `$direct`.
- [?] The edit form uses travelChanges rather than direct PATCH requests. _(I use a oDraftModel and bind every input field to it, does this count?)_
- [?] Changes remain pending until Save, with the backend values unchanged before submission.
- [?] Cancel restores stored values and clears pending changes. _(no cancel button but clicking in another element of the list toggles of the edit mode and clears the information. I could implement a button in a short time)_
- [?] Saving multiple fields submits $batch and persists the data. _(the data survives closing tab and server shutdown)_
- [?] A failed inner PATCH is not reported as success; the user can correct or discard it.  _(what do you mean by that?)_
- [ ] Conflicting actions cannot run while editing or submitting. _(what do you mean by that?)_

# Milestone 5

- [?] The overview, detail screen, Travel and Booking maintenance, and Save/Cancel workflow work together. _(the detail screen is the edit screen. I think they are fine side-by-side. However the Travel and Booking are just two separate services)_
- [X] All required tests have been performed and recorded.
- [X] Normal use produces no unhandled errors in the browser console; saved changes persist after refresh.
- [X] The main actions remain accessible at different screen widths. _(I used AI to do a responsive layout)_
