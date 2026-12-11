# Airplane Wearline

A small, dependency-free web app for tracking aircraft maintenance by operating hours.

## Features
- Add airplanes, then add machines and parts to each one (engine, landing gear, hydraulics, avionics, and more)
- Every part has a service interval and an action: **Maintain** or **Replace**
- Alarm schedule with five columns: **2 h**, **8 h**, **24 h**, **48 h** and **80 h** (a part crossing 80 h gives a soft beep and notification)
- Overdue and 2 h items trigger a banner, a beep and (optionally) a browser notification
- **Week overview** of everything to replace or maintain in the next 168 operating hours
- Log flown hours per airplane; mark a part done to reset its interval
- Edit every airplane, part, and the title; add as many parts as you need, or load a standard set that covers the whole airplane
- **History and logs** tab: every service, flown-hours and part change is logged automatically; add, edit or delete entries and search them
- Two clocks per airplane (flight time and machine time); each part counts by one of them
- Marking a part done asks for the next service interval and an optional note
- A standard set of ~240 parts covers every major system
- **Service costs** tab: labor hours x hourly rate, cost of parts and other costs per repair, with totals; fill them in when marking a part done or add and edit entries by hand
- **Today** tab: work for any day, overdue work, and parts due within 24 h that you can add to the day with one click
- **Month plan** tab: calendar with minor and major service or repairs, plus a material planning list (to order, ordered, in stock)
- Data is saved in your browser (localStorage); a demo airplane is included

## Run it
Open `index.html` in a browser. No build step.

## Publish with GitHub Pages
1. Push this folder to a GitHub repository
2. Settings → Pages → Deploy from branch → `main` / root
3. Open the URL GitHub gives you

## Put it on GitHub
```bash
cd airplane-wearline
git init
git add .
git commit -m "Initial commit: Airplane Wearline"
git branch -M main
git remote add origin https://github.com/<your-user>/airplane-wearline.git
git push -u origin main
```

## Structure
Everything (styles, code and the background photo) is inside `index.html`, so it works as a single file.

> Training and planning aid only. Real aircraft maintenance must follow your approved maintenance programme and certified personnel.
