import { Files } from "./pages/Files";
import { PhotoUpload } from "./components/PhotoUpload";
import { motion } from "framer-motion";
import { Check, Plus } from "lucide-react";
import { money, spent } from "./domain/garage";
import { tabs } from "./navigation";
import { db } from "./services/supabase";
import { Logo } from "./components/Brand";
import { Modifications } from "./pages/Modifications";
import { useCarZip } from "./hooks/useCarZip";
import { Login } from "./pages/Login";
import { Header } from "./components/Header";
import { Dashboard } from "./pages/Dashboard";
import { Journal } from "./pages/Journal";
import { Finance } from "./pages/Finance";
import { Gallery } from "./pages/Gallery";
import { Diagnostics } from "./pages/Diagnostics";
import { Dialog } from "./components/Dialog";

export function App() {
  const app = useCarZip();
  const {
    loading,
    user,
    notice,
    page,
    mods,
    changesVersion,
    record,
    popup,
    upload,
  } = app;
  if (loading)
    return (
      <div className="splash">
        <Logo />
      </div>
    );
  if (db && !user) return <Login {...app} />;
  return (
    <>
      {notice > 0 && (
        <div role="status" className="toast">
          <Check size={17} />
          Сохранено
        </div>
      )}
      {app.libraryProgress && (
        <div role="status" className="fileBusy">
          <span>{app.libraryProgress}</span>
        </div>
      )}
      <Header {...app} />
      <motion.main
        key={page}
        className={"wrap page" + page}
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
      >
        {!page ? (
          <Dashboard {...app} />
        ) : (
          <>
            <div className="heading">
              <h2>{tabs[page]}</h2>
              {page === 1 && (
                <button
                  className="yellow newOrder"
                  onClick={() => record(undefined, "Ремонт")}
                >
                  <Plus /> Заказ-наряд
                </button>
              )}
              {page === 3 && <PhotoUpload upload={upload} />}
              {page === 5 && mods.length > 0 && (
                <p>Вложено · {money(spent(mods))}</p>
              )}
            </div>
            {page === 5 && (
              <Modifications key={changesVersion} rows={mods} record={record} />
            )}
            {page === 6 && <Files {...app} />}
            {page === 1 && <Journal {...app} />}
            {page === 2 && <Finance {...app} />}
            {page === 3 && <Gallery {...app} />}
            {page === 4 && <Diagnostics {...app} />}
          </>
        )}
      </motion.main>
      {popup && <Dialog {...app} />}
    </>
  );
}
