# Prompt log

One line per request to the AI: date, the prompt, what it did. (The agent adds these; fix them if they are wrong.)

2026-12-08 | "Ask me for the class password and put it in .env, set TEAM to my team (ask me), and run npm run check to make sure you can reach the database. Then look at a few real documents in sample_airbnb.listingsAndReviews and build my first page: a search box for city or neighborhood, showing the matching listings as cards with photo, name, price per night and rating. Start the app and tell me how to open it." | Configured the local team environment, verified MongoDB, and built a city/neighborhood listing search page.

2026-12-08 | "Add a feature to let the user filter listings to only see ones that are available for a user-entered date." | Added an estimated date filter using the dataset’s rolling availability totals and labeled the old snapshot limitations.

2026-12-08 | "Remove the feature that was just implemented with the date search" | Removed the date picker, date filtering, and related availability messaging.

2026-12-08 | "add another screen with a dashboard that shows average price for the location that the user enters" | Added a linked dashboard screen that calculates and displays average nightly listing price by city or neighborhood.

2026-12-08 | "The average price dashboard should include a bar chart that lets the user hover over and see examples of places to stay from that price range" | Added a database-generated price-range bar chart with hover and keyboard-focus examples on the dashboard.

2026-12-08 | "add a feature that allows a user to save listings to their \"saved stays\", which can be viewed all together in another spot on the website" | Added browser-local saved stays, save/remove buttons on listing cards, and a linked page to view the saved listings together.

2026-12-08 | "Small fixes: change the \"save stay\" button to \"add to saved.\" In the saved stays tab, make it so the cards are the same size as in the search tab." | Changed the save button label and kept saved cards at the same grid width as search cards.

2026-12-08 | "After searching for a location in the price dashboard and hovering over a bar in the graph, allow the user to click on that bar and see all of the listings that are in that price range for that location, as if they had searched for only those location. it can bring them back to the search page" | Made each chart bar link to all matching listings on the search page with the selected location and price range applied.

2026-12-08 | "change \"remove from saved stays\" to \"unsave\". and change \"add to saved\" to \"save\". also make it smaller on the card" | Shortened the save/unsave button labels and made the buttons compact on listing cards.

2026-12-08 | "get past chats" | Listed the available past chat sessions.
2026-12-08 | "create a copy of this repo" | Created an isolated Git worktree copy at /info430/stay-finder on branch stay-finder-copy.

2026-12-08 | "push everything from this repo to https://github.com/ecwpz/stay-finder" | Committed the repository changes and pushed them to GitHub.
2026-12-08 | "can it be done without a SSH key" | Explained HTTPS alternatives for pushing to GitHub without SSH.
2026-12-08 | "are you asking me to run those commands from here in the codespaces terminal?" | Clarified that push commands can be run in the Codespaces terminal after GitHub HTTPS authentication.
2026-12-08 | "install gh?" | Installed GitHub CLI from Debian's package repository and verified it runs.
2026-12-08 | "and you can't run that for me?" | Started GitHub CLI device sign-in and confirmed the user authenticated over HTTPS.
2026-12-08 | "can i work within this repo and keep pushing to the other repo" | Confirmed this workspace's main branch pushes to ecwpz/stay-finder over HTTPS.
2026-12-08 | "when i opened my codespace in that repo i could only see the readme file" | Verified GitHub main contains the app files and explained how to refresh or check the Codespace branch.
2026-12-08 | "add a button on each card that says \"add review\" and a new tab to view reviews" | Added review buttons and a Reviews page for submitting and viewing reviews.
2026-12-08 | "added reviews should be saved just like saved stays" | Switched reviews to browser localStorage so they persist like saved stays.

