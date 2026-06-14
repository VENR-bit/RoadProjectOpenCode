(function(){
/* global React, PROJECT, fmt, LKR, Lotus, Ico, ICONS, Nav, Hero, About, Tech */
const {
  useState,
  useEffect,
  useRef,
  useMemo
} = window;
const LANES = 5;
const M_PER_LANE = PROJECT.totalMeters / LANES; // 122
const STORE_KEY = "rideekanda_pledges_v2";
const SEED = [{
  id: "s1",
  name: "The Silva Family",
  message: "For our late mother.",
  meters: 18,
  donated: true
}, {
  id: "s2",
  name: "Anonymous",
  message: "",
  meters: 30,
  donated: true
}, {
  id: "s3",
  name: "Dhamma Friends, Colombo",
  message: "May all beings be at ease.",
  meters: 23,
  donated: true
}, {
  id: "s4",
  name: "Nimal & Kumari",
  message: "",
  meters: 12,
  donated: false
}, {
  id: "s5",
  name: "A. Fernando",
  message: "In gratitude.",
  meters: 8,
  donated: true
}, {
  id: "s6",
  name: "Meditation Group, Kandy",
  message: "",
  meters: 15,
  donated: false
}];
function loadPledges() {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (raw) {
      const p = JSON.parse(raw);
      if (Array.isArray(p)) return p;
    }
  } catch (e) {}
  return SEED.slice();
}

/* ===================== ROAD VISUAL (single bar) ===================== */
function Road({
  pledges,
  pavedMeters,
  newId
}) {
  const total = PROJECT.totalMeters;
  // Completed (black) first, then pledged (grey dotted), then blank remainder.
  const donated = pledges.filter(p => p.donated);
  const pledged = pledges.filter(p => !p.donated);
  const ordered = [...donated, ...pledged];
  let cursor = 0;
  const spans = ordered.map(p => {
    const start = cursor;
    cursor += p.meters;
    return {
      ...p,
      start,
      end: cursor,
      mid: start + p.meters / 2
    };
  });
  const [active, setActive] = useState(null);
  const [caret, setCaret] = useState(null);
  const trackRef = useRef(null);
  function locate(e) {
    const el = trackRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const x = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    setCaret(x * 100);
    const meter = x * total;
    const hit = spans.find(s => meter >= s.start && meter < s.end);
    setActive(hit ? hit.id : null);
  }
  function clear() {
    setActive(null);
    setCaret(null);
  }
  return /*#__PURE__*/React.createElement("div", {
    className: "roadbox"
  }, /*#__PURE__*/React.createElement("div", {
    className: "rbar-stage",
    onPointerMove: locate,
    onPointerDown: locate,
    onPointerLeave: clear
  }, /*#__PURE__*/React.createElement("div", {
    className: "rbar"
  }, /*#__PURE__*/React.createElement("div", {
    className: "rbar-track",
    ref: trackRef
  }, spans.map(s => /*#__PURE__*/React.createElement("div", {
    key: s.id,
    className: "rseg " + (s.donated ? "rseg--done" : "rseg--pledged") + (active === s.id ? " is-active" : "") + (s.id === newId ? " rseg--new" : ""),
    style: {
      left: s.start / total * 100 + "%",
      width: s.meters / total * 100 + "%"
    }
  })), caret != null && /*#__PURE__*/React.createElement("div", {
    className: "rcaret",
    style: {
      left: caret + "%"
    }
  })), (() => {
    const TIERS = [72, 40, 104];
    let upN = 0,
      downN = 0;
    return spans.map((s, i) => {
      const isActive = active === s.id;
      const up = i % 2 === 0;
      const elev = TIERS[(up ? upN++ : downN++) % TIERS.length];
      const midPct = s.mid / total * 100;
      const rightAnchor = midPct > 68;
      return /*#__PURE__*/React.createElement("div", {
        key: "p" + s.id,
        className: "rptr " + (up ? "rptr--up" : "rptr--down") + (isActive ? " is-active" : ""),
        style: {
          left: midPct + "%",
          "--h": elev + "px"
        },
        onMouseEnter: () => setActive(s.id),
        onMouseLeave: () => setActive(null)
      }, /*#__PURE__*/React.createElement("div", {
        className: "rptr__dot"
      }), /*#__PURE__*/React.createElement("div", {
        className: "rptr__line"
      }), /*#__PURE__*/React.createElement("div", {
        className: "rlabel" + (s.donated ? "" : " rlabel--pledged") + (rightAnchor ? " rlabel--ra" : "")
      }, /*#__PURE__*/React.createElement("span", {
        className: "rlabel__m"
      }, s.meters, "m"), " ", s.name));
    });
  })())), /*#__PURE__*/React.createElement("div", {
    className: "ruler"
  }, [0, 122, 244, 366, 488, 610].map(m => /*#__PURE__*/React.createElement("span", {
    key: m
  }, m === 0 ? "0 m" : m === 610 ? "610 m" : fmt(m)))));
}

/* ===================== PLEDGE CARD ===================== */
function PledgeCard({
  remaining,
  onPledge,
  onDonate,
  justPledged,
  onReset
}) {
  const [name, setName] = useState("");
  const [meters, setMeters] = useState(10);
  const [message, setMessage] = useState("");
  const [err, setErr] = useState("");
  const m = meters === "" ? 0 : meters;
  const cost = m * PROJECT.costPerMeter;
  const quick = [1, 5, 10, 25, 50, 100];
  const clampMeters = v => Math.max(1, Math.min(remaining, v || 1));
  function submit() {
    if (!name.trim()) {
      setErr("Please add a name for the road marker.");
      return;
    }
    if (remaining <= 0) {
      setErr("The road is fully pledged — thank you!");
      return;
    }
    setErr("");
    onPledge({
      name: name.trim(),
      meters: clampMeters(meters),
      message: message.trim()
    });
    setName("");
    setMessage("");
    setMeters(10);
  }
  if (justPledged) {
    const done = justPledged.donated;
    return /*#__PURE__*/React.createElement("div", {
      className: "pledge"
    }, /*#__PURE__*/React.createElement("div", {
      style: {
        textAlign: "center",
        marginBottom: 6
      }
    }, /*#__PURE__*/React.createElement(Lotus, {
      className: ""
    })), /*#__PURE__*/React.createElement("h3", {
      style: {
        textAlign: "center"
      }
    }, done ? "Sādhu! Thank you." : "Your meters are reserved."), /*#__PURE__*/React.createElement("p", {
      className: "pledge__hint",
      style: {
        textAlign: "center"
      }
    }, done ? /*#__PURE__*/React.createElement(React.Fragment, null, "Your gift of ", /*#__PURE__*/React.createElement("b", null, justPledged.meters, " m"), " is now part of the road. Your name marks it forever.") : /*#__PURE__*/React.createElement(React.Fragment, null, "You've pledged ", /*#__PURE__*/React.createElement("b", null, justPledged.meters, " linear meters"), ". Complete your donation to lay the concrete.")), /*#__PURE__*/React.createElement("div", {
      className: "pledge__cost"
    }, /*#__PURE__*/React.createElement("span", {
      className: "l"
    }, done ? "Donated" : "Amount to donate"), /*#__PURE__*/React.createElement("span", {
      className: "v"
    }, /*#__PURE__*/React.createElement(LKR, null, fmt(justPledged.meters * PROJECT.costPerMeter)))), !done && /*#__PURE__*/React.createElement("button", {
      className: "btn btn--saffron btn--block",
      onClick: () => onDonate(justPledged.id)
    }, /*#__PURE__*/React.createElement(Ico, {
      d: ICONS.heart,
      style: {
        width: 18,
        height: 18
      }
    }), " Donate ", `LKR ${fmt(justPledged.meters * PROJECT.costPerMeter)}`), /*#__PURE__*/React.createElement("button", {
      className: "btn btn--ghost btn--block",
      style: {
        marginTop: 10
      },
      onClick: onReset
    }, done ? "Pledge more meters" : "Pledge another stretch"), !done && /*#__PURE__*/React.createElement("p", {
      className: "pledge__note"
    }, "Your stretch is held on the road below. It stays open (unpaved) until your donation is complete."));
  }
  return /*#__PURE__*/React.createElement("div", {
    className: "pledge"
  }, /*#__PURE__*/React.createElement("h3", null, "Pave a stretch of road"), /*#__PURE__*/React.createElement("p", {
    className: "pledge__hint"
  }, "Choose how many linear meters to pledge. Each meter is ", /*#__PURE__*/React.createElement("b", null, "LKR\xA08,872"), " of finished concrete."), /*#__PURE__*/React.createElement("div", {
    className: "field"
  }, /*#__PURE__*/React.createElement("label", null, "Your name \u2014 as it appears on the road"), /*#__PURE__*/React.createElement("input", {
    className: "input",
    value: name,
    placeholder: "e.g. The Perera Family",
    onChange: e => setName(e.target.value)
  })), /*#__PURE__*/React.createElement("div", {
    className: "field"
  }, /*#__PURE__*/React.createElement("label", null, "Linear meters to pledge"), /*#__PURE__*/React.createElement("div", {
    className: "feetfield"
  }, /*#__PURE__*/React.createElement("input", {
    className: "feetfield__input",
    type: "text",
    inputMode: "numeric",
    pattern: "[0-9]*",
    value: meters === "" ? "" : meters,
    placeholder: "0",
    "aria-label": "Number of linear meters to pledge",
    onChange: e => {
      const digits = e.target.value.replace(/[^0-9]/g, "");
      if (digits === "") {
        setMeters("");
        return;
      }
      setMeters(Math.min(remaining, parseInt(digits, 10)));
    },
    onBlur: () => setMeters(f => f === "" || f < 1 ? 1 : f)
  }), /*#__PURE__*/React.createElement("span", {
    className: "feetfield__suffix"
  }, "linear\xA0meters")), /*#__PURE__*/React.createElement("div", {
    className: "quickset"
  }, quick.map(q => /*#__PURE__*/React.createElement("button", {
    key: q,
    className: meters === q ? "on" : "",
    onClick: () => setMeters(clampMeters(q))
  }, q, " m")))), /*#__PURE__*/React.createElement("div", {
    className: "field"
  }, /*#__PURE__*/React.createElement("label", null, "A short dedication ", /*#__PURE__*/React.createElement("span", {
    style: {
      textTransform: "none",
      letterSpacing: 0,
      color: "var(--ink-faint)"
    }
  }, "(optional)")), /*#__PURE__*/React.createElement("textarea", {
    className: "input",
    value: message,
    placeholder: "May all beings be well\u2026",
    onChange: e => setMessage(e.target.value)
  })), err && /*#__PURE__*/React.createElement("p", {
    className: "warn"
  }, err), /*#__PURE__*/React.createElement("div", {
    className: "pledge__cost"
  }, /*#__PURE__*/React.createElement("span", {
    className: "l"
  }, m, " m \xD7 LKR 8,872"), /*#__PURE__*/React.createElement("span", {
    className: "v"
  }, /*#__PURE__*/React.createElement(LKR, null, fmt(cost)))), /*#__PURE__*/React.createElement("button", {
    className: "btn btn--primary btn--block",
    onClick: submit,
    disabled: remaining <= 0
  }, remaining <= 0 ? "Road fully pledged 🙏" : /*#__PURE__*/React.createElement(React.Fragment, null, "Pledge these ", m, " meters ", /*#__PURE__*/React.createElement(Ico, {
    d: ICONS.arrow,
    style: {
      width: 18,
      height: 18
    }
  }))), /*#__PURE__*/React.createElement("p", {
    className: "pledge__note"
  }, remaining > 0 ? `${fmt(remaining)} m of road still open to pledge.` : "Every meter has found a donor."));
}

/* ===================== PAVER SECTION ===================== */
function Paver({
  pledges,
  pavedMeters,
  pct,
  remaining,
  onPledge,
  onDonate,
  justPledged,
  setJustPledged,
  newId
}) {
  return /*#__PURE__*/React.createElement("section", {
    className: "section paver",
    id: "road"
  }, /*#__PURE__*/React.createElement("div", {
    className: "wrap"
  }, /*#__PURE__*/React.createElement("div", {
    className: "center",
    style: {
      maxWidth: 720,
      margin: "0 auto"
    }
  }, /*#__PURE__*/React.createElement("p", {
    className: "kicker kicker--center"
  }, "Pave the Road"), /*#__PURE__*/React.createElement("h2", {
    className: "title"
  }, "Your name, set in ", /*#__PURE__*/React.createElement("span", {
    className: "h-em"
  }, "concrete"), "."), /*#__PURE__*/React.createElement("p", {
    className: "lede"
  }, "Each pledge lays a real stretch of the 610-meter road. Watch it pave, meter by meter, as the community comes together. The rough gravel that remains is the work still to be done.")), /*#__PURE__*/React.createElement("div", {
    className: "roadmeta",
    style: {
      marginTop: 44
    }
  }, /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("div", {
    className: "roadmeta__big"
  }, /*#__PURE__*/React.createElement("b", null, fmt(pavedMeters)), " of 610 m paved"), /*#__PURE__*/React.createElement("div", {
    className: "roadmeta__sub"
  }, fmt(remaining), " meters of forest road still open \xB7 ", pct, "% complete")), /*#__PURE__*/React.createElement("div", {
    className: "roadmeta__legend"
  }, /*#__PURE__*/React.createElement("span", null, /*#__PURE__*/React.createElement("i", {
    className: "swatch swatch--done"
  }), " Completed"), /*#__PURE__*/React.createElement("span", null, /*#__PURE__*/React.createElement("i", {
    className: "swatch swatch--pledged"
  }), " Pledged"), /*#__PURE__*/React.createElement("span", null, /*#__PURE__*/React.createElement("i", {
    className: "swatch swatch--open"
  }), " To be paved"))), /*#__PURE__*/React.createElement("div", {
    className: "paver__layout"
  }, /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement(Road, {
    pledges: pledges,
    pavedMeters: pavedMeters,
    newId: newId
  }), /*#__PURE__*/React.createElement(Donors, {
    pledges: pledges
  })), /*#__PURE__*/React.createElement(PledgeCard, {
    remaining: remaining,
    onPledge: onPledge,
    onDonate: onDonate,
    justPledged: justPledged,
    onReset: () => setJustPledged(null)
  }))));
}
function Donors({
  pledges
}) {
  const ordered = pledges.slice().reverse();
  return /*#__PURE__*/React.createElement("div", {
    className: "donors"
  }, /*#__PURE__*/React.createElement("div", {
    className: "donors__head"
  }, /*#__PURE__*/React.createElement("h4", null, "Those who have given"), /*#__PURE__*/React.createElement("span", {
    className: "donors__count"
  }, pledges.length, " supporters")), /*#__PURE__*/React.createElement("div", {
    className: "donorgrid"
  }, ordered.map(p => /*#__PURE__*/React.createElement("div", {
    className: "donorcard",
    key: p.id
  }, /*#__PURE__*/React.createElement("div", {
    className: "donorcard__m"
  }, p.meters, /*#__PURE__*/React.createElement("small", null, "m")), /*#__PURE__*/React.createElement("div", {
    className: "donorcard__nm"
  }, p.name, p.message && /*#__PURE__*/React.createElement("div", {
    className: "msg"
  }, "\"", p.message, "\"")), /*#__PURE__*/React.createElement("span", {
    className: "donorcard__badge " + (p.donated ? "badge--done" : "badge--pledged")
  }, p.donated ? "Donated" : "Pledged")))));
}

/* ===================== BUDGET ===================== */
function Budget({
  pavedMeters,
  pledgedLKR,
  donatedLKR
}) {
  const total = PROJECT.totalBudget;
  const donatedPct = donatedLKR / total * 100;
  const pledgedOnlyPct = (pledgedLKR - donatedLKR) / total * 100;
  const remaining = total - pledgedLKR;
  return /*#__PURE__*/React.createElement("section", {
    className: "section budget",
    id: "budget"
  }, /*#__PURE__*/React.createElement("div", {
    className: "wrap budget__grid"
  }, /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("p", {
    className: "kicker"
  }, "Transparency"), /*#__PURE__*/React.createElement("h2", {
    className: "title"
  }, "Every rupee, ", /*#__PURE__*/React.createElement("span", {
    className: "h-em"
  }, "accounted for"), "."), /*#__PURE__*/React.createElement("p", {
    className: "lede",
    style: {
      marginBottom: 30
    }
  }, "This is a community offering. The budget below moves the moment a pledge is made \u2014 what has been donated, what has been pledged, and what is still needed to finish the road."), /*#__PURE__*/React.createElement("div", {
    className: "bigbar"
  }, /*#__PURE__*/React.createElement("div", {
    className: "bigbar__track"
  }, /*#__PURE__*/React.createElement("div", {
    className: "bigbar__done",
    style: {
      width: donatedPct + "%"
    }
  }), /*#__PURE__*/React.createElement("div", {
    className: "bigbar__pledged",
    style: {
      width: pledgedOnlyPct + "%"
    }
  })), /*#__PURE__*/React.createElement("div", {
    className: "bigbar__labels"
  }, /*#__PURE__*/React.createElement("span", null, Math.round(pledgedLKR / total * 100), "% pledged"), /*#__PURE__*/React.createElement("span", null, "Goal \xB7 ", /*#__PURE__*/React.createElement(LKR, null, fmt(total)))))), /*#__PURE__*/React.createElement("div", {
    className: "budrows"
  }, /*#__PURE__*/React.createElement("div", {
    className: "budrow budrow--total"
  }, /*#__PURE__*/React.createElement("div", {
    className: "budrow__l"
  }, /*#__PURE__*/React.createElement("span", {
    className: "budrow__chip",
    style: {
      background: "var(--paper-3)"
    }
  }), /*#__PURE__*/React.createElement("div", {
    className: "budrow__k"
  }, "Total project budget", /*#__PURE__*/React.createElement("small", null, "610 m \xB7 full 1:3:5 concrete scope"))), /*#__PURE__*/React.createElement("div", {
    className: "budrow__v"
  }, /*#__PURE__*/React.createElement(LKR, null, fmt(total)))), /*#__PURE__*/React.createElement("div", {
    className: "budrow"
  }, /*#__PURE__*/React.createElement("div", {
    className: "budrow__l"
  }, /*#__PURE__*/React.createElement("span", {
    className: "budrow__chip",
    style: {
      background: "var(--forest)"
    }
  }), /*#__PURE__*/React.createElement("div", {
    className: "budrow__k"
  }, "Donated & collected", /*#__PURE__*/React.createElement("small", null, "concrete already funded"))), /*#__PURE__*/React.createElement("div", {
    className: "budrow__v"
  }, /*#__PURE__*/React.createElement(LKR, null, fmt(donatedLKR)))), /*#__PURE__*/React.createElement("div", {
    className: "budrow"
  }, /*#__PURE__*/React.createElement("div", {
    className: "budrow__l"
  }, /*#__PURE__*/React.createElement("span", {
    className: "budrow__chip",
    style: {
      background: "var(--saffron)"
    }
  }), /*#__PURE__*/React.createElement("div", {
    className: "budrow__k"
  }, "Pledged, awaiting donation", /*#__PURE__*/React.createElement("small", null, "reserved meters not yet paid"))), /*#__PURE__*/React.createElement("div", {
    className: "budrow__v"
  }, /*#__PURE__*/React.createElement(LKR, null, fmt(pledgedLKR - donatedLKR)))), /*#__PURE__*/React.createElement("div", {
    className: "budrow"
  }, /*#__PURE__*/React.createElement("div", {
    className: "budrow__l"
  }, /*#__PURE__*/React.createElement("span", {
    className: "budrow__chip",
    style: {
      background: "var(--paper-3)",
      boxShadow: "inset 0 0 0 1.5px var(--gravel)"
    }
  }), /*#__PURE__*/React.createElement("div", {
    className: "budrow__k"
  }, "Still to be raised", /*#__PURE__*/React.createElement("small", null, fmt(PROJECT.totalMeters - pavedMeters), " m of road remaining"))), /*#__PURE__*/React.createElement("div", {
    className: "budrow__v"
  }, /*#__PURE__*/React.createElement(LKR, null, fmt(remaining)))))));
}

/* ===================== CTA + FOOTER ===================== */
function CTA() {
  return /*#__PURE__*/React.createElement("section", {
    className: "section cta"
  }, /*#__PURE__*/React.createElement("div", {
    className: "wrap center"
  }, /*#__PURE__*/React.createElement("div", {
    className: "cta__lotus"
  }, /*#__PURE__*/React.createElement(Lotus, null)), /*#__PURE__*/React.createElement("p", {
    className: "kicker kicker--center"
  }, "An Act of Generosity"), /*#__PURE__*/React.createElement("h2", null, "Lay one meter of the path, ", /*#__PURE__*/React.createElement("span", {
    style: {
      fontStyle: "italic"
    }
  }, "and walk it forever.")), /*#__PURE__*/React.createElement("p", {
    className: "lede"
  }, "Whether you pave a single meter or a hundred, every contribution carries practitioners quietly into the forest at Rideekanda. May your generosity bear fruit."), /*#__PURE__*/React.createElement("div", {
    className: "cta__cta"
  }, /*#__PURE__*/React.createElement("a", {
    className: "btn btn--saffron",
    href: "#road"
  }, "Pledge a linear meter ", /*#__PURE__*/React.createElement(Ico, {
    d: ICONS.arrow,
    style: {
      width: 18,
      height: 18
    }
  })), /*#__PURE__*/React.createElement("a", {
    className: "btn btn--ghost",
    href: PROJECT.mapUrl,
    target: "_blank",
    rel: "noopener",
    style: {
      color: "#ECE7D7",
      boxShadow: "inset 0 0 0 1.5px rgba(236,231,215,.3)"
    }
  }, "Visit the site \u2197"))));
}
function Footer() {
  return /*#__PURE__*/React.createElement("footer", {
    className: "footer"
  }, /*#__PURE__*/React.createElement("div", {
    className: "wrap footer__inner"
  }, /*#__PURE__*/React.createElement("div", {
    className: "footer__brand"
  }, /*#__PURE__*/React.createElement(Lotus, {
    className: "brand__mark"
  }), /*#__PURE__*/React.createElement("span", {
    className: "brand__txt"
  }, /*#__PURE__*/React.createElement("span", {
    className: "brand__name",
    style: {
      fontFamily: "var(--display)",
      fontSize: 18
    }
  }, "Rideekanda Forest Monastery"), /*#__PURE__*/React.createElement("span", {
    className: "brand__sub",
    style: {
      fontSize: 10.5,
      letterSpacing: ".18em",
      textTransform: "uppercase"
    }
  }, "Road Construction Project"))), /*#__PURE__*/React.createElement("small", null, "A community Dh\u0101na offering \xB7 610 m concrete road \xB7 LKR 8,872 per linear meter")));
}

/* ===================== TOAST ===================== */
function Toast({
  msg,
  show
}) {
  return /*#__PURE__*/React.createElement("div", {
    className: "toast" + (show ? " show" : "")
  }, /*#__PURE__*/React.createElement(Ico, {
    d: ICONS.check,
    style: {
      width: 18,
      height: 18
    }
  }), " ", msg);
}

/* ===================== VERTICAL CARPET ROAD ===================== */
const ROLL_MS = 1300;
function VRoad({
  pledges
}) {
  const total = PROJECT.totalMeters;
  const donated = pledges.filter(p => p.donated);
  const pledged = pledges.filter(p => !p.donated);
  const ordered = [...donated, ...pledged];
  let cursor = 0;
  const spans = ordered.map(p => {
    const start = cursor;
    cursor += p.meters;
    return {
      ...p,
      start,
      end: cursor,
      mid: start + p.meters / 2
    };
  });
  const pavedMeters = cursor;
  const donatedMeters = donated.reduce((a, p) => a + p.meters, 0);
  const pledgedMeters = pledged.reduce((a, p) => a + p.meters, 0);
  const blankMeters = total - pavedMeters;
  const [active, setActive] = useState(null);
  const [caret, setCaret] = useState(null);
  const [rolling, setRolling] = useState(true);
  const stageRef = useRef(null);
  useEffect(() => {
    const t = setTimeout(() => setRolling(false), ROLL_MS + 80);
    return () => clearTimeout(t);
  }, []);
  function locate(e) {
    const el = stageRef.current;
    if (!el) return;
    const road = el.querySelector(".vroad-track");
    const rect = road.getBoundingClientRect();
    const fracFromBottom = Math.max(0, Math.min(1, 1 - (e.clientY - rect.top) / rect.height));
    setCaret(fracFromBottom * 100);
    const meter = fracFromBottom * total;
    const hit = spans.find(s => meter >= s.start && meter < s.end);
    setActive(hit ? hit.id : null);
  }
  function clear() {
    setActive(null);
    setCaret(null);
  }
  return /*#__PURE__*/React.createElement("div", {
    className: "vstage",
    ref: stageRef,
    onPointerMove: locate,
    onPointerDown: locate,
    onPointerLeave: clear
  }, /*#__PURE__*/React.createElement("div", {
    className: "vlegend"
  }, /*#__PURE__*/React.createElement("span", null, /*#__PURE__*/React.createElement("i", {
    className: "vleg--done"
  }), " Completed ", /*#__PURE__*/React.createElement("b", null, fmt(donatedMeters), "\u00a0", "m")), /*#__PURE__*/React.createElement("span", null, /*#__PURE__*/React.createElement("i", {
    className: "vleg--pledged"
  }), " Pledged ", /*#__PURE__*/React.createElement("b", null, fmt(pledgedMeters), "\u00a0", "m")), /*#__PURE__*/React.createElement("span", null, /*#__PURE__*/React.createElement("i", {
    className: "vleg--open"
  }), " To be paved ", /*#__PURE__*/React.createElement("b", null, fmt(blankMeters), "\u00a0", "m"))), /*#__PURE__*/React.createElement("div", {
    className: "vroad" + (rolling ? " vroad--rolling" : ""),
    style: {
      "--roll-ms": ROLL_MS + "ms"
    }
  }, /*#__PURE__*/React.createElement("span", {
    className: "vcap vcap--bot"
  }, "0 m"), /*#__PURE__*/React.createElement("span", {
    className: "vcap vcap--top"
  }, "610 m"), /*#__PURE__*/React.createElement("div", {
    className: "vroad-track"
  }, /*#__PURE__*/React.createElement("div", {
    className: "vroad-surface"
  }, spans.map(s => /*#__PURE__*/React.createElement("div", {
    key: s.id,
    className: "vseg " + (s.donated ? "vseg--done" : "vseg--pledged") + (active === s.id ? " is-active" : ""),
    style: {
      bottom: s.start / total * 100 + "%",
      height: s.meters / total * 100 + "%"
    }
  })))), rolling && /*#__PURE__*/React.createElement("div", {
    className: "vroad-roll"
  }), caret != null && /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement("div", {
    className: "vcaret-glow",
    style: {
      bottom: caret + "%"
    }
  }), /*#__PURE__*/React.createElement("div", {
    className: "vcaret",
    style: {
      bottom: caret + "%"
    }
  })), spans.map(s => {
    const isActive = active === s.id;
    const delay = s.mid / total * ROLL_MS + 180;
    return /*#__PURE__*/React.createElement("div", {
      key: "l" + s.id,
      className: "vlabel" + (s.donated ? "" : " vlabel--pledged") + (isActive ? " is-active" : ""),
      style: {
        bottom: s.mid / total * 100 + "%",
        transform: "translateY(50%)" + (isActive ? " scale(1.16)" : ""),
        animationDelay: delay + "ms"
      },
      onMouseEnter: () => setActive(s.id),
      onMouseLeave: () => setActive(null)
    }, /*#__PURE__*/React.createElement("span", null, /*#__PURE__*/React.createElement("span", {
      className: "vlabel__m"
    }, s.meters, "m"), " ", s.name), /*#__PURE__*/React.createElement("span", {
      className: "vlabel__dot"
    }), /*#__PURE__*/React.createElement("span", {
      className: "vlabel__tick",
      style: {
        top: "50%"
      }
    }));
  })));
}

/* ===================== FLOATING PROGRESS BUTTON ===================== */
function ProgressFab({
  pct,
  onClick
}) {
  return /*#__PURE__*/React.createElement("button", {
    className: "fab",
    onClick: onClick,
    "aria-label": "View road progress"
  }, /*#__PURE__*/React.createElement("span", {
    className: "fab__ring",
    style: {
      "--p": pct
    }
  }, /*#__PURE__*/React.createElement("span", {
    className: "fab__pct"
  }, pct, /*#__PURE__*/React.createElement("small", null, "%"))), /*#__PURE__*/React.createElement("span", {
    className: "fab__txt"
  }, /*#__PURE__*/React.createElement("b", null, "Road progress"), /*#__PURE__*/React.createElement("span", null, "Tap to see the road")));
}

/* ===================== PROGRESS MODAL ===================== */
function ProgressModal({
  open,
  onClose,
  pledges,
  pct,
  pavedMeters,
  donatedMeters
}) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    if (!open) {
      setMounted(false);
      return;
    }
    const r = requestAnimationFrame(() => setMounted(true));
    const onKey = e => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      cancelAnimationFrame(r);
      window.removeEventListener("keydown", onKey);
    };
  }, [open, onClose]);
  if (!open) return null;
  const pledgedOnly = pavedMeters - donatedMeters;
  return /*#__PURE__*/React.createElement("div", {
    className: "pmodal" + (mounted ? " is-open" : ""),
    onMouseDown: e => {
      if (e.target === e.currentTarget) onClose();
    }
  }, /*#__PURE__*/React.createElement("div", {
    className: "pmodal__panel"
  }, /*#__PURE__*/React.createElement("button", {
    className: "pmodal__close",
    onClick: onClose,
    "aria-label": "Close"
  }, /*#__PURE__*/React.createElement(Ico, {
    d: "M6 6l12 12M18 6L6 18",
    style: {
      width: 18,
      height: 18
    }
  })), /*#__PURE__*/React.createElement("div", {
    className: "pmodal__head"
  }, /*#__PURE__*/React.createElement("p", {
    className: "kicker kicker--center"
  }, "The Road So Far"), /*#__PURE__*/React.createElement("h3", null, "Watch the road ", /*#__PURE__*/React.createElement("em", null, "roll out")), /*#__PURE__*/React.createElement("div", {
    className: "pmodal__big"
  }, /*#__PURE__*/React.createElement("b", null, fmt(pavedMeters)), " of 610 m underway \xB7 ", pct, "% complete")), /*#__PURE__*/React.createElement(VRoad, {
    pledges: pledges
  })));
}

/* ===================== APP ===================== */
function App() {
  const [pledges, setPledges] = useState(loadPledges);
  const [justPledged, setJustPledged] = useState(null);
  const [newId, setNewId] = useState(null);
  const [toast, setToast] = useState({
    msg: "",
    show: false
  });
  const [progressOpen, setProgressOpen] = useState(false);
  const toastTimer = useRef(null);
  useEffect(() => {
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify(pledges));
    } catch (e) {}
  }, [pledges]);
  function flash(msg) {
    setToast({
      msg,
      show: true
    });
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(t => ({
      ...t,
      show: false
    })), 2800);
  }
  const pavedMeters = useMemo(() => pledges.reduce((s, p) => s + p.meters, 0), [pledges]);
  const donatedMeters = useMemo(() => pledges.filter(p => p.donated).reduce((s, p) => s + p.meters, 0), [pledges]);
  const remaining = Math.max(0, PROJECT.totalMeters - pavedMeters);
  const pct = Math.round(pavedMeters / PROJECT.totalMeters * 100);
  const pledgedLKR = pavedMeters * PROJECT.costPerMeter;
  const donatedLKR = donatedMeters * PROJECT.costPerMeter;
  function handlePledge({
    name,
    meters,
    message
  }) {
    const id = "p" + Date.now();
    const p = {
      id,
      name,
      meters,
      message,
      donated: false
    };
    setPledges(list => [...list, p]);
    setJustPledged(p);
    setNewId(id);
    flash(`${meters} m reserved on the road — complete your donation below.`);
    setTimeout(() => {
      const el = document.getElementById("road");
      if (el) window.scrollTo({
        top: el.offsetTop - 60,
        behavior: "smooth"
      });
    }, 60);
  }
  function handleDonate(id) {
    setPledges(list => list.map(p => p.id === id ? {
      ...p,
      donated: true
    } : p));
    setJustPledged(jp => jp && jp.id === id ? {
      ...jp,
      donated: true
    } : jp);
    flash("Sādhu! Your donation completes that stretch of road. 🙏");
  }
  return /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement(Nav, null), /*#__PURE__*/React.createElement(Hero, {
    stats: {
      pavedMeters: fmt(pavedMeters),
      pct
    }
  }), /*#__PURE__*/React.createElement(About, null), /*#__PURE__*/React.createElement(Tech, null), /*#__PURE__*/React.createElement(Paver, {
    pledges: pledges,
    pavedMeters: pavedMeters,
    pct: pct,
    remaining: remaining,
    onPledge: handlePledge,
    onDonate: handleDonate,
    justPledged: justPledged,
    setJustPledged: setJustPledged,
    newId: newId
  }), /*#__PURE__*/React.createElement(Budget, {
    pavedMeters: pavedMeters,
    pledgedLKR: pledgedLKR,
    donatedLKR: donatedLKR
  }), /*#__PURE__*/React.createElement(CTA, null), /*#__PURE__*/React.createElement(Footer, null), /*#__PURE__*/React.createElement(Toast, {
    msg: toast.msg,
    show: toast.show
  }), /*#__PURE__*/React.createElement(ProgressFab, {
    pct: pct,
    onClick: () => setProgressOpen(true)
  }), /*#__PURE__*/React.createElement(ProgressModal, {
    open: progressOpen,
    onClose: () => setProgressOpen(false),
    pledges: pledges,
    pct: pct,
    pavedMeters: pavedMeters,
    donatedMeters: donatedMeters
  }));
}
ReactDOM.createRoot(document.getElementById("root")).render(/*#__PURE__*/React.createElement(App, null));
})();
