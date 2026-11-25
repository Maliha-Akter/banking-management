// import Footer from "@/components/Footer";
import Navbar from "@/components/Navbar";
import { ReactNode } from "react";

interface MainLayoutProps {
  children: ReactNode;
}

export default function MainLayout({ children }: MainLayoutProps) {
  return (
    <div className="min-h-screen flex flex-col bg-[#F2F8F6] text-[#1B2330]">
      <Navbar />
      <div className="grow flex flex-col">{children}</div>
      {/* <Footer /> */}
    </div>
  );
}