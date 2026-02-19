import React from 'react';
import { Outlet } from 'react-router-dom';
import Sidebar from './Sidebar';
import Header from './Header';
import MobileNav from './MobileNav';
import ChatWidget from './ChatWidget';

const Layout = () => {
  return (
    <div className="min-h-screen bg-gradient-to-br from-[#F8F9FA] to-[#E9ECEF]">
      <Sidebar />
      <div className="lg:pl-72 min-h-screen">
        <div className="max-w-[1600px] mx-auto p-4">
          <Header />
          <main>
            <Outlet />
          </main>
        </div>
      </div>
      <MobileNav />
      <ChatWidget />
    </div>
  );
};

export default Layout;