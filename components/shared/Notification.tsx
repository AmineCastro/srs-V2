
import React from 'react';
import type { NotificationType } from '../../types';

interface NotificationProps {
  notification: NotificationType | null;
}

const Notification: React.FC<NotificationProps> = ({ notification }) => {
  if (!notification) return null;

  const baseClasses = "fixed top-5 right-5 z-[100] px-6 py-4 rounded-lg shadow-xl text-white transition-all duration-300 ease-in-out transform";
  
  const typeClasses = {
    success: "bg-rose-500",
    error: "bg-red-500",
    info: "bg-blue-500"
  };

  const Icon = () => {
      switch(notification.type) {
          case 'success':
              return (
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 mr-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
              );
          case 'error':
               return (
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 mr-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2m7-2a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
               );
          case 'info':
               return (
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 mr-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
               );
          default:
              return null;
      }
  }

  return (
    <div className={`${baseClasses} ${typeClasses[notification.type]}`} role="alert">
        <div className="flex items-center">
            <Icon />
            <p className="font-semibold">{notification.message}</p>
        </div>
    </div>
  );
};

export default Notification;