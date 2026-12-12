/* ==========================================================
   Off the Clock — personal metrics
   ----------------------------------------------------------
   This is the only file to edit when your numbers change.
   - Update the values below, change `updated`, save, push.
   - `sample: true` shows a "Sample data" tag on the dashboard.
     Set it to false once these are your real numbers.
   - To show your Power BI report too, paste its
     "Publish to web" link into `powerBiEmbedUrl`
     (Power BI: File > Embed report > Publish to web).
   ========================================================== */

window.OFF_THE_CLOCK = {
  sample: true,
  month: "December 2026",        // the month the tiles describe
  updated: "Dec 12, 2026",       // shown as "Last updated …"
  powerBiEmbedUrl: "",           // e.g. "https://app.powerbi.com/view?r=..."

  // Stat tiles. `previous` is last month's value (leave it out for no comparison).
  tiles: [
    { label: "Cups of coffee",  period: "this month", value: 38,  previous: 44 },
    { label: "Books read",      period: "this year",  value: 14 },
    { label: "Miles run",       period: "this month", value: 46,  previous: 52 },
    { label: "Workouts",        period: "this month", value: 15,  previous: 13 },
    { label: "Pages read",      period: "this month", value: 820, previous: 760 },
    { label: "Meals delivered", period: "this month", value: 24,  previous: 22 }
  ],

  // Column chart: miles run per month (oldest first).
  milesByMonth: [
    { label: "Jul", value: 38 },
    { label: "Aug", value: 41 },
    { label: "Sep", value: 55 },
    { label: "Oct", value: 49 },
    { label: "Nov", value: 52 },
    { label: "Dec", value: 46 }
  ],

  // Line chart: cups of coffee per week (oldest first).
  coffeeByWeek: [
    { label: "Oct 20", value: 10 },
    { label: "Oct 27", value: 12 },
    { label: "Nov 3",  value: 9 },
    { label: "Nov 10", value: 11 },
    { label: "Nov 17", value: 13 },
    { label: "Nov 24", value: 8 },
    { label: "Dec 1",  value: 12 },
    { label: "Dec 8",  value: 14 }
  ]
};
