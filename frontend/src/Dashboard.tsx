import { useState, useEffect } from 'react';
import { 
  LineChart, 
  Wallet, 
  Zap, 
  TrendingUp, 
  Store, 
  ChevronRight,
  Download,
  Clock,
  Info,
  AlertTriangle,
  CheckCircle2,
  BrainCircuit,
  BarChart3
} from 'lucide-react';
import { PieChart, Pie, Cell, Tooltip as RechartsTooltip, ResponsiveContainer } from 'recharts';
import { motion, AnimatePresence } from 'framer-motion';

// Mock Data Models
const formatCurrency = (val: number) => `₹${(val / 100000).toFixed(1)}L`;
const formatNumber = (val: number) => val.toLocaleString();

export default function Dashboard() {
  const [revenue, setRevenue] = useState<number>(800000);
  const [isLoading, setIsLoading] = useState(true);

  // Simulate API load
  useEffect(() => {
    setIsLoading(true);
    const timer = setTimeout(() => setIsLoading(false), 800);
    return () => clearTimeout(timer);
  }, [revenue]);

  // Derived metrics based on selected revenue assumption
  const yearlyRevenue = revenue * 12;
  const franchiseFee = 500000;
  const roi = ((yearlyRevenue * 0.25) / franchiseFee) * 100; // Mock calculation
  const payback = (franchiseFee / (revenue * 0.15)).toFixed(1); // Months mock

  const kpis = [
    { label: 'Projected ROI', value: `${roi.toFixed(1)}%`, icon: TrendingUp, color: 'text-success' },
    { label: 'Payback Period', value: `${payback} Months`, icon: Clock, color: 'text-accent-blue' },
    { label: 'Avg Outlet Revenue', value: formatCurrency(revenue), icon: Store, color: 'text-white' },
    { label: 'AI Readiness', value: '94/100', icon: Zap, color: 'text-success' },
    { label: 'Scale100x Est. Rev', value: formatCurrency(yearlyRevenue * 0.05), icon: Wallet, color: 'text-accent-blue' },
  ];

  const donutData = [
    { name: 'Franchise Fee', value: 5, color: '#3b82f6' },
    { name: 'Royalty', value: 8, color: '#6366f1' },
    { name: 'Operations', value: 45, color: '#8b5cf6' },
    { name: 'Marketing', value: 12, color: '#ec4899' },
    { name: 'Profit Margin', value: 30, color: '#10b981' },
  ];

  const tableData = [
    { year: 'Year 1', outlets: 1, rev: yearlyRevenue, cost: yearlyRevenue * 0.65, profit: yearlyRevenue * 0.35, scale100: yearlyRevenue * 0.05 },
    { year: 'Year 2', outlets: 3, rev: yearlyRevenue * 3.2, cost: yearlyRevenue * 3.2 * 0.6, profit: yearlyRevenue * 3.2 * 0.4, scale100: yearlyRevenue * 3.2 * 0.05 },
    { year: 'Year 3', outlets: 8, rev: yearlyRevenue * 8.5, cost: yearlyRevenue * 8.5 * 0.55, profit: yearlyRevenue * 8.5 * 0.45, scale100: yearlyRevenue * 8.5 * 0.05 },
  ];

  return (
    <div className="min-h-screen bg-background text-white selection:bg-accent-blue/30 p-4 md:p-8">
      {/* Header */}
      <header className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <div className="w-8 h-8 rounded-lg bg-accent-blue flex items-center justify-center">
              <BrainCircuit className="w-5 h-5 text-white" />
            </div>
            <h1 className="text-xl font-semibold tracking-tight">Scale100x.Ai</h1>
          </div>
          <h2 className="text-2xl font-bold tracking-tight text-slate-100 mt-2">Franchise ROI Dashboard</h2>
          <p className="text-sm text-muted mt-1 flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-success animate-pulse"></span>
            Last updated 2 mins ago
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button className="flex items-center gap-2 px-4 py-2 bg-card hover:bg-border border border-border rounded-lg text-sm font-medium transition-colors">
            <Download className="w-4 h-4" />
            Export Report
          </button>
        </div>
      </header>

      {/* Sensitivity Slider */}
      <motion.div 
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="mb-8 p-6 bg-card border border-border rounded-xl flex flex-col md:flex-row items-center gap-6"
      >
        <div className="flex-shrink-0">
          <h3 className="text-sm font-medium text-muted mb-1">Revenue Assumptions</h3>
          <p className="text-sm">Adjust monthly revenue expectations</p>
        </div>
        <div className="flex-grow w-full max-w-md ml-auto flex bg-[#0A0A0F] p-1 rounded-lg border border-border">
          {[600000, 800000, 1000000].map((val) => (
            <button
              key={val}
              onClick={() => setRevenue(val)}
              className={`flex-1 py-2 text-sm font-medium rounded-md transition-all ${
                revenue === val 
                  ? 'bg-accent-blue text-white shadow-sm' 
                  : 'text-muted hover:text-white'
              }`}
            >
              {formatCurrency(val)} / mo
            </button>
          ))}
        </div>
      </motion.div>

      {/* Main Grid */}
      <AnimatePresence mode="wait">
        {isLoading ? (
          <motion.div 
            key="skeleton"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4 mb-8"
          >
            {[1, 2, 3, 4, 5].map(i => (
              <div key={i} className="h-28 bg-card border border-border rounded-xl animate-pulse" />
            ))}
          </motion.div>
        ) : (
          <motion.div 
            key="content"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 mb-8"
          >
            {kpis.map((kpi, idx) => (
              <motion.div 
                key={idx}
                whileHover={{ y: -2 }}
                className="p-5 bg-card border border-border rounded-xl relative overflow-hidden group"
              >
                <div className="flex justify-between items-start mb-4">
                  <p className="text-sm font-medium text-muted">{kpi.label}</p>
                  <kpi.icon className={`w-4 h-4 ${kpi.color}`} />
                </div>
                <h3 className="text-2xl font-bold tracking-tight">{kpi.value}</h3>
                
                {/* Subtle gradient hover effect */}
                <div className="absolute inset-0 bg-gradient-to-tr from-accent-blue/0 via-accent-blue/0 to-accent-blue/5 opacity-0 group-hover:opacity-100 transition-opacity" />
              </motion.div>
            ))}
          </motion.div>
        )}
      </AnimatePresence>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
        {/* Revenue Split Chart */}
        <div className="p-6 bg-card border border-border rounded-xl lg:col-span-1 flex flex-col">
          <h3 className="text-base font-semibold mb-6 flex items-center gap-2">
            <PieChart className="w-4 h-4 text-muted" />
            Unit Economics Split
          </h3>
          <div className="flex-grow flex items-center justify-center min-h-[250px] relative">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={donutData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={80}
                  paddingAngle={5}
                  dataKey="value"
                  stroke="none"
                >
                  {donutData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <RechartsTooltip 
                  contentStyle={{ backgroundColor: '#111118', border: '1px solid #1f1f2e', borderRadius: '8px' }}
                  itemStyle={{ color: '#fff' }}
                />
              </PieChart>
            </ResponsiveContainer>
            <div className="absolute inset-0 flex items-center justify-center flex-col pointer-events-none">
              <span className="text-2xl font-bold">{formatCurrency(revenue)}</span>
              <span className="text-xs text-muted">Monthly</span>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3 mt-4">
            {donutData.map(item => (
              <div key={item.name} className="flex items-center gap-2 text-xs">
                <div className="w-2 h-2 rounded-full" style={{ backgroundColor: item.color }} />
                <span className="text-muted truncate">{item.name}</span>
                <span className="ml-auto font-medium">{item.value}%</span>
              </div>
            ))}
          </div>
        </div>

        {/* 3-Year Projection */}
        <div className="p-6 bg-card border border-border rounded-xl lg:col-span-2 overflow-x-auto">
          <div className="flex justify-between items-center mb-6">
            <h3 className="text-base font-semibold flex items-center gap-2">
              <BarChart3 className="w-4 h-4 text-muted" />
              3-Year Growth Projection
            </h3>
          </div>
          <table className="w-full text-sm text-left">
            <thead className="text-xs text-muted uppercase bg-[#0A0A0F] rounded-lg">
              <tr>
                <th className="px-4 py-3 rounded-l-lg font-medium">Timeline</th>
                <th className="px-4 py-3 font-medium text-right">Outlets</th>
                <th className="px-4 py-3 font-medium text-right">Revenue</th>
                <th className="px-4 py-3 font-medium text-right">Opex</th>
                <th className="px-4 py-3 font-medium text-right text-success">Net Profit</th>
                <th className="px-4 py-3 rounded-r-lg font-medium text-right text-accent-blue">Scale100x Cut</th>
              </tr>
            </thead>
            <tbody>
              {tableData.map((row, idx) => (
                <tr key={row.year} className="border-b border-border/50 hover:bg-white/[0.02] transition-colors">
                  <td className="px-4 py-4 font-medium">{row.year}</td>
                  <td className="px-4 py-4 text-right">{row.outlets}</td>
                  <td className="px-4 py-4 text-right">{formatCurrency(row.rev)}</td>
                  <td className="px-4 py-4 text-right text-muted">{formatCurrency(row.cost)}</td>
                  <td className="px-4 py-4 text-right text-success font-medium">{formatCurrency(row.profit)}</td>
                  <td className="px-4 py-4 text-right text-accent-blue font-medium">{formatCurrency(row.scale100)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Benchmark Panel */}
        <div className="p-6 bg-card border border-border rounded-xl">
          <h3 className="text-base font-semibold mb-6 flex items-center gap-2">
            <LineChart className="w-4 h-4 text-muted" />
            Market Benchmarks
          </h3>
          <div className="space-y-4">
            <div className="grid grid-cols-4 text-xs font-medium text-muted uppercase tracking-wider mb-2 px-2">
              <div className="col-span-1">Metric</div>
              <div className="text-right">Scale100x</div>
              <div className="text-right">Ind. QSR Avg</div>
              <div className="text-right">Top Quartile</div>
            </div>
            
            {[
              { label: 'Avg Rev', val1: formatCurrency(revenue), val2: '₹4.5L', val3: '₹9.2L' },
              { label: 'EBITDA', val1: '25%', val2: '14%', val3: '22%' },
              { label: 'Payback', val1: `${payback} mo`, val2: '28 mo', val3: '16 mo' },
              { label: 'Fee', val1: '₹5.0L', val2: '₹8.0L', val3: '₹12.0L' },
            ].map((row, i) => (
              <div key={i} className="grid grid-cols-4 text-sm items-center bg-[#0A0A0F] p-3 rounded-lg border border-border/50">
                <div className="col-span-1 text-muted font-medium">{row.label}</div>
                <div className="text-right font-semibold text-white">{row.val1}</div>
                <div className="text-right text-muted">{row.val2}</div>
                <div className="text-right text-muted">{row.val3}</div>
              </div>
            ))}
          </div>
        </div>

        {/* AI Insights */}
        <div className="p-6 bg-card border border-border rounded-xl flex flex-col">
          <h3 className="text-base font-semibold mb-6 flex items-center gap-2">
            <Zap className="w-4 h-4 text-accent-blue" />
            AI Predictive Insights
          </h3>
          <div className="space-y-3 flex-grow">
            <div className="p-4 rounded-lg bg-success/10 border border-success/20 flex gap-3 items-start">
              <CheckCircle2 className="w-5 h-5 text-success shrink-0 mt-0.5" />
              <div>
                <h4 className="text-sm font-medium text-success mb-1">High Growth Opportunity</h4>
                <p className="text-xs text-success/80 leading-relaxed">
                  Based on current demographics, a multi-unit rollout of 3 stores in Year 1 can accelerate your payback period by 14% due to shared kitchen logistics.
                </p>
              </div>
            </div>
            
            <div className="p-4 rounded-lg bg-alert/10 border border-alert/20 flex gap-3 items-start">
              <AlertTriangle className="w-5 h-5 text-alert shrink-0 mt-0.5" />
              <div>
                <h4 className="text-sm font-medium text-alert mb-1">Operational Risk Identified</h4>
                <p className="text-xs text-alert/80 leading-relaxed">
                  Staffing costs in metropolitan areas are trending 8% higher than the baseline model. We recommend setting aside a ₹2L buffer for Year 1 training.
                </p>
              </div>
            </div>

            <div className="p-4 rounded-lg bg-accent-blue/10 border border-accent-blue/20 flex gap-3 items-start">
              <Info className="w-5 h-5 text-accent-blue shrink-0 mt-0.5" />
              <div>
                <h4 className="text-sm font-medium text-accent-blue mb-1">Benchmark Advantage</h4>
                <p className="text-xs text-accent-blue/80 leading-relaxed">
                  Your projected 25% EBITDA margin outperforms the India QSR average by 11 points, primarily driven by the reduced ₹5L franchise entry fee.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
