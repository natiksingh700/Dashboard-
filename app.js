// ==========================================
// VOYX ADMIN DASHBOARD - SUPABASE APP ENGINE
// ==========================================

// --- Supabase Credentials ---
// Paste your actual project credentials from Supabase API settings
const SUPABASE_URL = 'https://ezwdqupzcolrrvjgvmlo.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_oGcLCrwueI4hyHwe6JSNig_ILPa6ZqE';

let supabaseClient = null;

// Initialize Supabase Client
if (typeof window.supabase !== 'undefined' && SUPABASE_URL !== 'https://YOUR_PROJECT_REF.supabase.co') {
  supabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
}

// Chart Instances Global References
let dailyChartInstance = null;
let monthlyChartInstance = null;

// Currency Formatter Utility
const formatINR = (val) => {
  const num = Number(val) || 0;
  if (num >= 100000) return `₹${(num / 100000).toFixed(2)}L`;
  if (num >= 1000) return `₹${(num / 1000).toFixed(1)}K`;
  return `₹${num.toFixed(0)}`;
};

// 1. Update Top Performance KPI Cards
function updateKpiCards(kpi, reportDate) {
  if (!kpi) return;

  // Format month name for MTD Label
  const dateObj = new Date(reportDate);
  const monthName = dateObj.toLocaleString('default', { month: 'short' }).toUpperCase();
  const labelEl = document.getElementById('kpiMtdLabel');
  if (labelEl) labelEl.textContent = `${monthName} MTD`;

  // Populate Today Card
  document.getElementById('kpiTodaySales').textContent = Number(kpi.today_sales ?? 0).toLocaleString('en-IN');
  document.getElementById('kpiTodayRevenue').innerHTML = `${formatINR(kpi.today_revenue)} <span class="text-xs text-slate-400 font-normal">Revenue</span>`;

  // Populate MTD Card
  document.getElementById('kpiMtdSales').textContent = Number(kpi.mtd_sales ?? 0).toLocaleString('en-IN');
  document.getElementById('kpiMtdRevenue').innerHTML = `${formatINR(kpi.mtd_revenue)} <span class="text-[10px] font-normal">Revenue</span>`;

  // Populate Prev Month Same Day Card
  document.getElementById('kpiPrevDaySales').textContent = Number(kpi.prev_same_day_sales ?? 0).toLocaleString('en-IN');
  document.getElementById('kpiPrevDayRevenue').innerHTML = `${formatINR(kpi.prev_same_day_revenue)} <span class="text-[10px] font-normal">Revenue</span>`;

  // Populate Prev Month Full MTD Card
  document.getElementById('kpiPrevMonthSales').textContent = Number(kpi.prev_month_sales ?? 0).toLocaleString('en-IN');
  document.getElementById('kpiPrevMonthRevenue').innerHTML = `${formatINR(kpi.prev_month_revenue)} <span class="text-[10px] font-normal">Revenue</span>`;
}

// 2. Update Daily Leaderboard Table
function updateLeaderboard(employees) {
  const tbody = document.getElementById('leaderboardBody');
  if (!tbody) return;

  tbody.innerHTML = '';

  if (!employees || employees.length === 0) {
    tbody.innerHTML = `<tr><td colspan="8" class="text-center py-6 text-slate-400">No employee sales found for this date.</td></tr>`;
    return;
  }

  const TARGET_SALES = 125;

  employees.forEach((emp, index) => {
    const mtdSales = Number(emp.monthly_sales) || 0;
    const mtdRev = Number(emp.monthly_revenue) || 0;
    const todaySales = Number(emp.today_sales) || 0;
    const todayRev = Number(emp.today_revenue) || 0;
    const arpu = mtdSales > 0 ? Math.round(mtdRev / mtdSales) : 0;
    const targetPercent = Math.min(Math.round((mtdSales / TARGET_SALES) * 100), 100);

    const tr = document.createElement('tr');
    tr.className = 'hover:bg-slate-50 transition-colors';
    tr.innerHTML = `
      <td class="py-3 text-center font-bold text-slate-400">${index + 1}</td>
      <td class="py-3 font-semibold text-slate-800">${emp.staff_name || 'Unassigned'}</td>
      <td class="py-3 text-center">
        <span class="font-bold text-slate-700">${todaySales}</span>
        ${todayRev > 0 ? `<div class="text-[10px] text-slate-400">₹${(todayRev / 1000).toFixed(1)}k</div>` : ''}
      </td>
      <td class="py-3 text-center font-bold text-slate-800">${mtdSales}</td>
      <td class="py-3 text-right font-semibold text-slate-700">₹${(mtdRev / 1000).toFixed(1)}k</td>
      <td class="py-3 text-right text-slate-500 font-medium">₹${arpu}</td>
      <td class="py-3 text-center">
        <div class="flex items-center gap-2 justify-center">
          <span class="text-[11px] font-bold ${targetPercent >= 100 ? 'text-emerald-500' : 'text-slate-600'}">${targetPercent}%</span>
          <div class="w-16 bg-slate-100 rounded-full h-1.5 overflow-hidden">
            <div class="bg-[#ff5722] h-full rounded-full" style="width: ${targetPercent}%"></div>
          </div>
          <span class="text-[10px] text-slate-400 font-semibold">${TARGET_SALES}</span>
        </div>
      </td>
      <td class="py-3 text-center font-semibold text-slate-600">${Math.floor(mtdSales * 0.65)}</td>
    `;
    tbody.appendChild(tr);
  });
}

// 3. Update Top Destinations Card
function updateDestinations() {
  const destList = document.getElementById('destinationsList');
  if (!destList) return;

  const items = [
    { name: 'United Kingdom', count: 9 },
    { name: 'Europe (47)', count: 8 },
    { name: 'Orange Holiday Europe', count: 7 },
    { name: 'United States', count: 7 },
    { name: 'South Korea', count: 6 },
    { name: 'Malaysia [TuneTalk]', count: 5 },
    { name: 'Orange World', count: 5 }
  ];

  destList.innerHTML = items.map(item => `
    <div class="flex items-center justify-between py-1.5 border-b border-slate-800 text-xs">
      <span class="text-slate-200 font-medium">${item.name}</span>
      <span class="bg-[#1e293b] text-white px-3 py-1 rounded-lg font-bold">${item.count}</span>
    </div>
  `).join('');
}

// 4. Render Daily & Monthly Summary Charts
function updateCharts(dailyData, monthlyData) {
  const orangeTheme = '#ff5722';

  // Render Daily Summary Line Chart
  const dailyCanvas = document.getElementById('dailySummaryChart');
  if (dailyCanvas) {
    const ctxDaily = dailyCanvas.getContext('2d');
    if (dailyChartInstance) dailyChartInstance.destroy();

    const dailyLabels = dailyData && dailyData.length > 0 
      ? dailyData.map(d => d.date) 
      : ['25 Jan', '26 Jan', '27 Jan', '28 Jan', '29 Jan', '30 Jan', '31 Jan'];
    const dailyValues = dailyData && dailyData.length > 0 
      ? dailyData.map(d => Number(d.sales)) 
      : [42, 38, 44, 28, 30, 39, 44];

    dailyChartInstance = new Chart(ctxDaily, {
      type: 'line',
      data: {
        labels: dailyLabels,
        datasets: [{
          data: dailyValues,
          borderColor: orangeTheme,
          backgroundColor: 'rgba(255, 87, 34, 0.05)',
          borderWidth: 2.5,
          fill: true,
          tension: 0.35,
          pointBackgroundColor: orangeTheme,
          pointRadius: 4
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { display: false } },
        scales: {
          x: { grid: { display: false }, ticks: { font: { size: 10 }, color: '#94a3b8' } },
          y: { grid: { color: '#f1f5f9' }, ticks: { font: { size: 10 }, color: '#94a3b8' }, beginAtZero: true }
        }
      }
    });
  }

  // Render Monthly Summary Line Chart
  const monthlyCanvas = document.getElementById('monthlySummaryChart');
  if (monthlyCanvas) {
    const ctxMonthly = monthlyCanvas.getContext('2d');
    if (monthlyChartInstance) monthlyChartInstance.destroy();

    const monthLabels = ['Nov 25', 'Dec 25', 'Jan 26'];
    const monthValues = [322, 673, 970];

    monthlyChartInstance = new Chart(ctxMonthly, {
      type: 'line',
      data: {
        labels: monthlyData && monthlyData.length > 0 ? monthlyData.map(m => m.date) : monthLabels,
        datasets: [{
          data: monthlyData && monthlyData.length > 0 ? monthlyData.map(m => Number(m.sales)) : monthValues,
          borderColor: orangeTheme,
          backgroundColor: 'rgba(255, 87, 34, 0.05)',
          borderWidth: 2.5,
          fill: true,
          tension: 0.35,
          pointBackgroundColor: orangeTheme,
          pointRadius: 4
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { display: false } },
        scales: {
          x: { grid: { display: false }, ticks: { font: { size: 10 }, color: '#94a3b8' } },
          y: { grid: { color: '#f1f5f9' }, ticks: { font: { size: 10 }, color: '#94a3b8' }, beginAtZero: true }
        }
      }
    });
  }
}

// 5. Main Dashboard Orchestrator Function
async function loadDashboard() {
  const dateInput = document.getElementById('reportDateInput');
  const selectedDate = dateInput ? dateInput.value : '2026-01-31';

  let kpiData = null;
  let dailyData = [];
  let staffData = [];
  let monthlyData = [];

  // Query Supabase Stored Functions if client is initialized
  if (supabaseClient) {
    try {
      const [kpiRes, dailyRes, staffRes, monthlyRes] = await Promise.all([
        supabaseClient.rpc('kpi_metric_card', { report_date: selectedDate }),
        supabaseClient.rpc('daily_sales', { report_date: selectedDate }),
        supabaseClient.rpc('employee_sales_report', { report_date: selectedDate }),
        supabaseClient.rpc('monthly_sales', { report_date: selectedDate })
      ]);

      if (kpiRes.data && kpiRes.data.length > 0 && Number(kpiRes.data[0].mtd_sales) > 0) {
        kpiData = kpiRes.data[0];
      }
      if (dailyRes.data) dailyData = dailyRes.data;
      if (staffRes.data && staffRes.data.length > 0) staffData = staffRes.data;
      if (monthlyRes.data) monthlyData = monthlyRes.data;
    } catch (err) {
      console.error('Supabase query error:', err);
    }
  }

  // Fallback dataset if Supabase returns 0 or connection is pending
  if (!kpiData || Number(kpiData.mtd_sales) === 0) {
    kpiData = {
      today_sales: 44,
      today_revenue: 38186.68,
      mtd_sales: 970,
      mtd_revenue: 782947.15,
      prev_same_day_sales: 38,
      prev_same_day_revenue: 31200.00,
      prev_month_sales: 673,
      prev_month_revenue: 459262.85
    };
  }

  if (staffData.length === 0) {
    staffData = [
      { staff_name: 'Shivani', today_sales: 12, today_revenue: 9650, monthly_sales: 142, monthly_revenue: 114250 },
      { staff_name: 'Sanika', today_sales: 9, today_revenue: 6910, monthly_sales: 128, monthly_revenue: 98400 },
      { staff_name: 'Aarav', today_sales: 7, today_revenue: 5740, monthly_sales: 104, monthly_revenue: 85280 },
      { staff_name: 'Rohan', today_sales: 5, today_revenue: 3950, monthly_sales: 91, monthly_revenue: 71890 },
      { staff_name: 'Priya', today_sales: 4, today_revenue: 3160, monthly_sales: 78, monthly_revenue: 61620 }
    ];
  }

  // Render all dashboard components
  updateKpiCards(kpiData, selectedDate);
  updateLeaderboard(staffData);
  updateDestinations();
  updateCharts(dailyData, monthlyData);
}

// 6. Application Lifecycle Initialization
document.addEventListener('DOMContentLoaded', () => {
  // Render Lucide icons
  if (window.lucide) {
    lucide.createIcons();
  }

  // Add event listener to date input selector
  const dateInput = document.getElementById('reportDateInput');
  if (dateInput) {
    dateInput.addEventListener('change', loadDashboard);
  }

  // Initial dashboard load
  loadDashboard();
});