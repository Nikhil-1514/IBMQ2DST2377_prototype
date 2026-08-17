import React from 'react';
import { 
  LayoutDashboard, 
  Map, 
  Binary, 
  TrendingUp, 
  Sparkles,
  Database,
  Search,
  User,
  Menu,
  X
} from 'lucide-react';

interface LayoutProps {
  children: React.ReactNode;
  activeTab: string;
  setActiveTab: (tab: string) => void;
  datasetStatus: string;
  rowCount: number;
}

export const Layout: React.FC<LayoutProps> = ({ 
  children, 
  activeTab, 
  setActiveTab,
  datasetStatus,
  rowCount
}) => {
  const [sidebarOpen, setSidebarOpen] = React.useState(false);

  const menuItems = [
    { id: 'dashboard', name: 'Dashboard', icon: LayoutDashboard },
    { id: 'clustering', name: 'Micro-Market Clustering', icon: Map },
    { id: 'prediction', name: 'Price Prediction', icon: Binary },
    { id: 'performance', name: 'Model Performance', icon: TrendingUp },
    { id: 'insights', name: 'Geographic Insights', icon: Sparkles },
  ];

  return (
    <div className="min-h-screen bg-[#0A0A0B] text-gray-100 flex font-sans">
      
      {/* Sidebar - Mobile toggle overlay */}
      {sidebarOpen && (
        <div 
          className="fixed inset-0 z-40 bg-black/60 md:hidden backdrop-blur-sm"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Left Sidebar */}
      <aside className={`
        fixed inset-y-0 left-0 z-50 w-64 border-r border-[#222329] bg-[#111216]/95 backdrop-blur-xl
        transform transition-transform duration-300 md:translate-x-0 md:static md:w-72 md:flex md:flex-col
        ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'}
      `}>
        <div className="h-16 flex items-center px-6 border-b border-[#222329] justify-between">
          <div className="flex items-center gap-2.5">
            <div className="h-8 w-8 rounded-lg bg-blue-600 flex items-center justify-center shadow-lg shadow-blue-500/20">
              <Sparkles className="h-4 w-4 text-white" />
            </div>
            <div>
              <h1 className="font-heading font-semibold text-[15px] tracking-wide text-white leading-none">
                AETHER ESTATE
              </h1>
              <span className="text-[10px] text-gray-500 font-medium tracking-widest uppercase">
                Analytics Engine
              </span>
            </div>
          </div>
          <button className="md:hidden text-gray-400 hover:text-white" onClick={() => setSidebarOpen(false)}>
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="flex-1 px-4 py-6 space-y-1.5 overflow-y-auto">
          {menuItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => {
                  setActiveTab(item.id);
                  setSidebarOpen(false);
                }}
                className={`
                  w-full flex items-center gap-3.5 px-4 py-3 rounded-xl text-[14px] font-medium tracking-wide
                  transition-all duration-200 group
                  ${isActive 
                    ? 'bg-blue-600/10 text-blue-400 border border-blue-500/20' 
                    : 'text-gray-400 hover:bg-[#15161A] hover:text-gray-100 border border-transparent'}
                `}
              >
                <Icon className={`h-4.5 w-4.5 transition-transform duration-200 group-hover:scale-110 ${isActive ? 'text-blue-400' : 'text-gray-400 group-hover:text-gray-200'}`} />
                {item.name}
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-[#222329] bg-[#0E0F12]/80">
          <div className="flex items-center gap-3 px-2 py-1.5">
            <div className="h-9 w-9 rounded-full bg-[#181920] border border-[#2B2C35] flex items-center justify-center">
              <Database className="h-4.5 w-4.5 text-blue-500" />
            </div>
            <div className="overflow-hidden">
              <p className="text-[12px] font-medium text-white truncate">California Housing</p>
              <p className="text-[10px] text-gray-500 truncate">{rowCount.toLocaleString()} valid records</p>
            </div>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        
        {/* Top Header */}
        <header className="h-16 border-b border-[#222329] bg-[#111216]/50 backdrop-blur-md flex items-center justify-between px-6 sticky top-0 z-30">
          <div className="flex items-center gap-4">
            <button 
              className="md:hidden text-gray-400 hover:text-white"
              onClick={() => setSidebarOpen(true)}
            >
              <Menu className="h-6 w-6" />
            </button>
            
            {/* Status indicator */}
            <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#15161A] border border-[#222329] text-[11px] font-medium text-gray-400">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
              Status: <span className="text-gray-200">{datasetStatus}</span>
            </div>
          </div>

          <div className="flex items-center gap-5">
            {/* Search mock */}
            <div className="relative hidden md:block">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-gray-500" />
              <input 
                type="text" 
                placeholder="Search micro-markets..." 
                className="w-56 bg-[#15161A] border border-[#222329] rounded-xl pl-9 pr-4 py-1.5 text-[12px] text-gray-200 focus:outline-none focus:border-blue-600 transition-colors"
              />
            </div>

            {/* Profile Avatar */}
            <div className="flex items-center gap-3 border-l border-[#222329] pl-5">
              <div className="text-right hidden md:block">
                <p className="text-[12px] font-medium text-gray-200">IBM Research Team</p>
                <p className="text-[10px] text-gray-500">Prototype Demo</p>
              </div>
              <div className="h-8.5 w-8.5 rounded-full bg-gradient-to-tr from-blue-600 to-purple-600 flex items-center justify-center border border-[#2B2C35]">
                <User className="h-4.5 w-4.5 text-white" />
              </div>
            </div>
          </div>
        </header>

        {/* Dynamic page contents wrapper */}
        <main className="flex-1 overflow-y-auto p-6 md:p-8 max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>

    </div>
  );
};
export default Layout;
