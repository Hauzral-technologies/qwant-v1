import { Routes, Route } from "react-router";
import { Toaster } from "sonner";
import { TradingStoreProvider } from "./lib/trading-store";
import Layout from "./components/Layout";
import Dashboard from "./pages/Dashboard";
import Watchlist from "./pages/Watchlist";
import Signals from "./pages/Signals";
import Portfolio from "./pages/Portfolio";
import Backtest from "./pages/Backtest";
import Tools from "./pages/Tools";
import Settings from "./pages/Settings";
import Subscription from "./pages/Subscription";
import MT5 from "./pages/MT5";
import Login from "./pages/Login";
import NotFound from "./pages/NotFound";

export default function App() {
  return (
    <TradingStoreProvider>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route element={<Layout />}>
          <Route path="/" element={<Dashboard />} />
          <Route path="/watchlist" element={<Watchlist />} />
          <Route path="/signals" element={<Signals />} />
          <Route path="/portfolio" element={<Portfolio />} />
          <Route path="/backtest" element={<Backtest />} />
          <Route path="/tools" element={<Tools />} />
          <Route path="/mt5" element={<MT5 />} />
          <Route path="/subscription" element={<Subscription />} />
          <Route path="/settings" element={<Settings />} />
        </Route>
        <Route path="*" element={<NotFound />} />
      </Routes>
      <Toaster
        position="bottom-right"
        theme="dark"
        toastOptions={{
          style: {
            background: "#0F1623",
            border: "1px solid #1E293B",
            color: "#F1F5F9",
          },
        }}
      />
    </TradingStoreProvider>
  );
}
