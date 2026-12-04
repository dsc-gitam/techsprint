export default function Gallery() {
  const r2Base = "https://pub-43648d99e7f84fa3ac40aed086ce9d23.r2.dev/gallery";

  return (
    <div className="photos_grid">
      <img
        className="grid_item object-top"
        src={`${r2Base}/1_gt8bkr.webp`}
        alt="Web Study Jams at GITAM University"
        loading="lazy"
      />
      <img
        className="grid_item"
        src={`${r2Base}/2_vl0eyx.webp`}
        alt="Hacktober Fest at GVP"
        loading="lazy"
      />
      <img
        className="grid_item"
        src={`${r2Base}/3_xogicy.webp`}
        alt="GDGoC GITAM Event"
        loading="lazy"
      />
      <img
        className="grid_item"
        src={`${r2Base}/4_ofokmf.webp`}
        alt="GDGoC GITAM Workshop"
        loading="lazy"
      />
      <img
        className="grid_item"
        src={`${r2Base}/5_ozbxvl.webp`}
        alt="GDGoC GITAM Session"
        loading="lazy"
      />
      <img
        className="grid_item"
        src={`${r2Base}/7_m9dqxk.webp`}
        alt="GDGoC GITAM Hackathon"
        loading="lazy"
      />
      <img
        className="grid_item"
        src={`${r2Base}/6_vrpc7j.webp`}
        alt="GDGoC GITAM Community"
        loading="lazy"
      />
      <img
        className="grid_item"
        src={`${r2Base}/8_zxs8dz.webp`}
        alt="Cloud Study Jams participants wearing their swags at MVGR"
        loading="lazy"
      />
      <div className="gallery_info p-4 md:p-8!">
        <div>
          <h2 className="text-2xl md:text-4xl! text-white!">GDGoC GITAM's<br />highlights</h2>

          <p className="text-white/70! text-sm md:text-base mt-2 md:mt-4">
            Past year's built lots of excitement. Check out photos from featured
            talks, hands-on learning sessions, and after-hours fun.
          </p>
        </div>
      </div>
    </div>
  );
}