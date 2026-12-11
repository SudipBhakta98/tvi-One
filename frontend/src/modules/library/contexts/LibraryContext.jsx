import React, { createContext, useContext, useState } from "react";

// Shared state for the Component Library screens:
//   components : every library component (with its suppliers) shown in the register and the detail dialog

const LibraryContext = createContext(null);

export const LibraryProvider = ({ children }) => {
  const [components, setComponents] = useState([]);

  const storeComponents = (responseData) => setComponents(responseData?.data || []);

  // Create / edit / supplier changes all return the full component, so one upsert keeps the register in sync.
  const upsertComponent = (updated) =>
    setComponents((prev) =>
      prev.some((item) => item._id === updated._id)
        ? prev.map((item) => (item._id === updated._id ? updated : item))
        : [updated, ...prev],
    );

  const removeComponent = (componentId) =>
    setComponents((prev) => prev.filter((item) => item._id !== componentId));

  return (
    <LibraryContext.Provider value={{ components, storeComponents, upsertComponent, removeComponent }}>
      {children}
    </LibraryContext.Provider>
  );
};

export const useLibrary = () => {
  const context = useContext(LibraryContext);
  if (!context) throw new Error("useLibrary must be used within a LibraryProvider");
  return context;
};
