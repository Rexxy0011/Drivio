import React from "react";
import { assets, menuLinks } from "../assets/assets";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useState } from "react";
import { useAppContext } from "../context/AppContext";
import toast from "react-hot-toast";
import { motion } from "motion/react";

const Navbar = () => {
  const { setShowLogin, user, logout, isOwner, axios, setIsOwner } =
    useAppContext();
  const location = useLocation();
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();

  const changeRole = async () => {
    try {
      const { data } = await axios.post("/api/owner/change-role");
      if (data.success) {
        setIsOwner(true);
        toast.success(data.message);
      } else {
        toast.error(data.message);
      }
    } catch (error) {
      console.error(error);
      toast.error(error.message);
    }
  };

  return (
    <motion.div
      initial={{ y: -20, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.5 }}
      className={`flex items-center justify-between px-6 md:px-16 lg:px-24 xl:px-32 py-4 text-gray-600 border-b border-borderColor relative transition-all ${location.pathname === "/" && "bg-light"}`}
    >
      <Link to="/" onClick={() => setOpen(false)} className="shrink-0">
        <motion.img
          whileHover={{ scale: 1.05 }}
          src={assets.Driviologo1}
          alt="Logo"
          className="h-7 w-auto"
        />
      </Link>

      <div
        className={`
        max-sm:fixed max-sm:top-16 max-sm:right-0 
        max-sm:h-screen max-sm:w-full 
        flex flex-col sm:flex-row 
        items-start sm:items-center 
        gap-4 sm:gap-8 
        max-sm:p-6
        transition-all duration-300 z-50
        ${location.pathname === "/" ? "bg-light" : "bg-white"}
        ${open ? "max-sm:translate-x-0" : "max-sm:translate-x-full"}
      `}
      >
        {menuLinks.map((link, index) => (
          <Link
            key={index}
            to={link.path}
            onClick={() => setOpen(false)}
            className="text-sm font-medium hover:opacity-70 transition"
          >
            {link.name}
          </Link>
        ))}

        <div className="hidden lg:flex items-center text-sm gap-2 border border-borderColor px-3 rounded-full max-w-56">
          <input
            type="text"
            className="py-1.5 w-full bg-transparent outline-none placeholder-gray-500"
            placeholder="Search product"
          />
          <img src={assets.search_icon} alt="search" />
        </div>
        <div className="flex max-sm:flex-col items-start sm:items-center gap-6 shrink-0">
          <button
            onClick={() => {
              setOpen(false);
              if (isOwner) return navigate("/owner");
              if (!user) return setShowLogin(true);
              changeRole();
            }}
            className="cursor-pointer whitespace-nowrap"
          >
            {isOwner ? "Dashboard" : "list cars"}
          </button>
          <button
            onClick={() => {
              setOpen(false);
              user ? logout() : setShowLogin(true);
            }}
            className="cursor-pointer whitespace-nowrap px-8 py-2 bg-primary hover:bg-primary-dull transition-all text-white rounded-lg"
          >
            {user ? "Logout" : "Login"}
          </button>
        </div>
      </div>
      <button
        className="sm:hidden cursor-pointer"
        aria-label="menu"
        onClick={() => setOpen(!open)}
      >
        <img src={open ? assets.close_icon : assets.menu_icon} alt="menu" />
      </button>
    </motion.div>
  );
};

export default Navbar;
