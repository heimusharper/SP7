if(window.polusDesktop)showRoster();
else{initMenu();setupIntro()}
setInterval(()=>{if(run)advance(m.gallery>=18?10000:m.pair?32:m.analog?1000:amps(m)>15?500:1)},50)
