"use client";

import { cn } from "@/lib/utils";
import Link, { type LinkProps } from "next/link";
import React, { useState, createContext, useContext } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Menu, X } from "lucide-react";

export interface SidebarNavLink {
  label: string;
  href: string;
  icon: React.JSX.Element | React.ReactNode;
  active?: boolean;
  badge?: string;
}

interface SidebarContextProps {
  open: boolean;
  setOpen: React.Dispatch<React.SetStateAction<boolean>>;
  mobileOpen: boolean;
  setMobileOpen: React.Dispatch<React.SetStateAction<boolean>>;
  animate: boolean;
}

const SidebarContext = createContext<SidebarContextProps | undefined>(
  undefined
);

export const useSidebar = () => {
  const context = useContext(SidebarContext);
  if (!context) {
    throw new Error("useSidebar must be used within a SidebarProvider");
  }
  return context;
};

export const SidebarProvider = ({
  children,
  open: openProp,
  setOpen: setOpenProp,
  animate = true,
}: {
  children: React.ReactNode;
  open?: boolean;
  setOpen?: React.Dispatch<React.SetStateAction<boolean>>;
  animate?: boolean;
}) => {
  const [openState, setOpenState] = useState(true);
  const [mobileOpen, setMobileOpen] = useState(false);

  const open = openProp !== undefined ? openProp : openState;
  const setOpen = setOpenProp !== undefined ? setOpenProp : setOpenState;

  return (
    <SidebarContext.Provider
      value={{ open, setOpen, mobileOpen, setMobileOpen, animate }}
    >
      {children}
    </SidebarContext.Provider>
  );
};

export const Sidebar = ({
  children,
  open,
  setOpen,
  animate,
}: {
  children: React.ReactNode;
  open?: boolean;
  setOpen?: React.Dispatch<React.SetStateAction<boolean>>;
  animate?: boolean;
}) => {
  return (
    <SidebarProvider open={open} setOpen={setOpen} animate={animate}>
      {children}
    </SidebarProvider>
  );
};

export const SidebarBody = (props: React.ComponentProps<typeof motion.div>) => {
  return (
    <>
      <DesktopSidebar {...props} />
      <MobileSidebar {...(props as React.ComponentProps<"div">)} />
    </>
  );
};

export const DesktopSidebar = ({
  className,
  children,
  ...props
}: React.ComponentProps<typeof motion.div>) => {
  const { open, animate } = useSidebar();
  return (
    <motion.aside
      aria-label="Primary portal sidebar"
      initial={false}
      className={cn(
        "h-full px-3 py-4 hidden md:flex md:flex-col bg-white border-r border-slate-200/80 flex-shrink-0 select-none",
        className
      )}
      animate={{
        width: animate ? (open ? 264 : 76) : 264,
      }}
      transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
      {...(props as React.ComponentProps<typeof motion.aside>)}
    >
      {children}
    </motion.aside>
  );
};

export const MobileSidebar = ({
  className,
  children,
  ...props
}: React.ComponentProps<"div">) => {
  const { mobileOpen, setMobileOpen } = useSidebar();
  return (
    <div
      className={cn(
        "h-14 px-4 flex flex-row md:hidden items-center justify-between bg-white border-b border-slate-200/80 w-full",
        className
      )}
      {...props}
    >
      <div className="flex items-center justify-between z-20 w-full">
        <span className="text-xs font-bold uppercase tracking-wider text-[#0090D0]">
          Tech Titans Portal
        </span>
        <button
          type="button"
          aria-label="Open navigation menu"
          onClick={() => setMobileOpen((v) => !v)}
          className="p-2 rounded-xl text-slate-800 hover:bg-slate-100 cursor-pointer"
        >
          <Menu className="h-5 w-5" />
        </button>
      </div>
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ x: "-100%", opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: "-100%", opacity: 0 }}
            transition={{
              duration: 0.24,
              ease: [0.22, 1, 0.36, 1],
            }}
            className="fixed h-full w-full inset-0 bg-white p-5 z-[100] flex flex-col justify-between overflow-y-auto"
          >
            <button
              type="button"
              aria-label="Close navigation menu"
              className="absolute right-5 top-5 z-50 p-2 rounded-xl text-slate-800 hover:bg-slate-100 cursor-pointer"
              onClick={() => setMobileOpen(false)}
            >
              <X className="h-5 w-5" />
            </button>
            <SidebarContext.Provider
              value={{
                open: true,
                setOpen: () => {},
                mobileOpen,
                setMobileOpen,
                animate: false,
              }}
            >
              {children}
            </SidebarContext.Provider>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export const SidebarLink = ({
  link,
  className,
  ...props
}: {
  link: SidebarNavLink;
  className?: string;
} & Omit<LinkProps, "href">) => {
  const { open, setMobileOpen } = useSidebar();
  return (
    <Link
      href={link.href}
      title={!open ? link.label : undefined}
      aria-current={link.active ? "page" : undefined}
      onClick={() => setMobileOpen(false)}
      className={cn(
        "group/sidebar relative flex h-10 items-center rounded-xl transition-all duration-150",
        open ? "gap-2.5 px-2.5 justify-start" : "justify-center px-0",
        link.active
          ? "bg-[#0090D0] text-white shadow-[0_6px_16px_-6px_rgba(0,144,208,0.55)]"
          : "text-slate-600 hover:bg-slate-100/90 hover:text-[#0B0F14]",
        className
      )}
      {...props}
    >
      <span className="grid h-8 w-8 flex-shrink-0 place-items-center rounded-lg transition-transform duration-150 group-hover/sidebar:scale-110">
        {link.icon}
      </span>
      {open && (
        <span className="truncate text-[13px] font-medium leading-none tracking-tight transition-transform duration-150 group-hover/sidebar:translate-x-0.5">
          {link.label}
        </span>
      )}
      {open && link.badge && (
        <span
          className={cn(
            "ml-auto rounded-full px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase",
            link.active
              ? "bg-white/20 text-white"
              : "bg-[#17996A]/12 text-[#106E4D]"
          )}
        >
          {link.badge}
        </span>
      )}
    </Link>
  );
};
