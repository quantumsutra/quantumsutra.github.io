/* A single ascending current. Altitude runs from 0 at Quantum through 1
   at Genome to 2 at Connectome. The verse links determine those positions. */
(() => {
  const main = document.querySelector('#main');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const {sin, cos, exp, min, max, abs, floor, PI} = Math;
  const TAU = 2 * PI;
  const clamp = x => min(1,max(x,0));
  const ease = x => x*x*(3-2*x);
  const bell = x => exp(-x*x);
  const mix = (a,b,k) => a+(b-a)*k;
  const cycle = 8.4;
  const ignition = .52;
  const travel = 2.94;
  const cores = [
    {key:'quantum',    rgb:[32,119,255], dot:'#78c4ff'},
    {key:'genome',     rgb:[14,225,146], dot:'#72ffcf'},
    {key:'connectome', rgb:[162,71,255], dot:'#deb0ff'}
  ];
  let current, dispose, paused = motion.matches, elapsed = 0;

  // A periodic, multi-scale noise map. The live flow samples it in moving
  // coordinates so the finer swirls travel with the luminous gas.
  function turbulence(random) {
    const tile = new Float32Array(256 * 256);
    for (let n=4; n<=128; n*=2) {
      const grid = Float32Array.from({length:n*n},() => random()*2-1);
      const strength = (4/n)**.76;
      for (let y=0; y<256; y++) {
        const v = y*n/256, j = floor(v), f = ease(v-j);
        const a = n*j, b = n*((j+1)%n);
        for (let x=0; x<256; x++) {
          const u = x*n/256, i = floor(u), k = (i+1)%n, g = ease(u-i);
          tile[y*256+x] += strength * mix(mix(grid[a+i],grid[a+k],g),mix(grid[b+i],grid[b+k],g),f);
        }
      }
    }
    return (x,y) => {
      const i = floor(x), j = floor(y);
      const a = (j&255)<<8, b = ((j+1)&255)<<8;
      const l = i&255, r = (i+1)&255;
      return mix(mix(tile[a+l],tile[a+r],x-i),mix(tile[b+l],tile[b+r],x-i),y-j);
    };
  }
  function lamp(rgb) {
    const tile = document.createElement('canvas');
    tile.width = tile.height = 160;
    const pen = tile.getContext('2d');
    const gradient = pen.createRadialGradient(80,80,0,80,80,80);
    for (const [p,a] of [[0,1],[.12,.77],[.32,.41],[.57,.14],[.82,.026],[1,0]]) {
      gradient.addColorStop(p,'rgba('+rgb+','+a+')');
    }
    pen.fillStyle = gradient;
    pen.fillRect(0,0,160,160);
    return tile;
  }
  const lights = cores.map(c => lamp(c.rgb));
  const gold = lamp([255,161,48]), pearl = lamp([255,238,183]);
  let noise;

  function attach(stage) {
    const canvas = stage.querySelector('canvas');
    const button = stage.querySelector('button');
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const rows = cores.map(b => stage.querySelector('.field-level.' + b.key));
    const books = cores.map(({key,rgb}) => {
      const book = main.querySelector('.layer-card.' + key + ' .book-display');
      book.style.setProperty('--core-rgb',rgb.join(','));
      return book;
    });
    const visible = new Set();
    const ys = [];
    const mist = document.createElement('canvas');
    const vapor = mist.getContext('2d');
    let pixels, width, height, pitch, radius, center, ink, turns;
    let frame, previous = 0, closed = false;
    let seed = 324;
    function random() {
      seed = (1664525*seed + 1013904223) >>> 0;
      return seed / 4294967296;
    }
    const dust = Array.from({length:1900}, () => ({
      x:random()*2-1, z:random()*2-1, phase:random(), size:.24+random()**4*1.06,
      speed:1+floor(random()*3), angle:random()*TAU
    }));
    noise ??= turbulence(random);

    function bloom(tile,x,y,rx,ry,alpha) {
      if (alpha <= .001) return;
      ctx.globalAlpha = min(1,alpha);
      ctx.drawImage(tile,x-rx,y-ry,rx*2,ry*2);
    }
    function star(x,y,r) {
      ctx.beginPath();
      ctx.moveTo(x-r,y);
      ctx.quadraticCurveTo(x,y,x,y-r*1.38);
      ctx.quadraticCurveTo(x,y,x+r,y);
      ctx.quadraticCurveTo(x,y,x,y+r*1.38);
      ctx.quadraticCurveTo(x,y,x-r,y);
      ctx.fill();
    }

    // The base is broad and turbulent. The radius contracts continuously
    // as the crest travels vertically up the centre. Only the surrounding
    // mist and particles turn around that fixed axis.
    const Y = u => ys[0]-pitch*u;
    const spread = u => .085+.87*exp(-.99*max(0,u));
    const edge = u => ease(clamp((u+.5)*2.6))*ease(clamp((2.52-u)*2.35));

    function smoke(head,active) {
      const w = mist.width, h = mist.height, data = pixels.data;
      const ox = 32*cos(turns), oy = 28*sin(turns);
      for (let j=0, index=0; j<h; j++) {
        const u = (ys[0]-height*(j+.5)/h)/pitch;
        const size = spread(u);
        const s = ease(clamp((u+.08)/1.14)), v = ease(clamp((u-.87)/1.18));
        const [a,b,c] = cores;
        const channel = k => mix(mix(a.rgb[k],b.rgb[k],s),c.rgb[k],v);
        const red = channel(0), green = channel(1), blue = channel(2);
        const front = active*bell((u-head+.09)*3.5);
        const envelope = edge(u)*(.66+.34*front);
        const extent = size*(1.22+.14*front);
        const twist = sin(7.8*u-3*turns);
        const up = 97*u-256*(turns/TAU);
        for (let i=0;i<w;i++) {
          const x = ((i+.5)*width/w-center)/radius;
          const q = x/extent;
          const curl = noise(118*x+ox,up+oy);
          const wisps = noise(102*q + 24*curl + ox,up-38*curl+32*q*twist);
          const d = q + .10*curl + .07*wisps - .055*twist;
          const density = .46 + .32*wisps + .145*curl;
          const f = envelope * clamp(1-abs(x)**6) * max(.12,density) * (1.23/(1+3.7*d*d+6*d*d*d*d));
          data[index++] = red;
          data[index++] = green;
          data[index++] = blue;
          data[index++] = 255*f;
        }
      }
      vapor.putImageData(pixels,0,0);
      ctx.globalAlpha = 1;
      ctx.drawImage(mist,0,0,width,height);
    }

    // Fine currents enter from both sides of the blue source. Their
    // tangent bends upward before they disappear into the central plume.
    function source(power) {
      ctx.strokeStyle = ink;
      for (let j=0;j<46;j++) {
        const d = dust[j], side = j%2===0 ? -1 : 1;
        const phase = turns*2+d.x*.93;
        const limit = .58+.45*d.phase;
        ctx.lineWidth = .42+d.size*.42;
        ctx.globalAlpha = (.056+d.size*.061)*(.94+power);
        ctx.beginPath();
        for (let k=0; k<=54;k++) {
          const f = k/54;
          const x = (1-f)*limit;
          const u = -.11 + .14*d.z + .1*sin(x*11+phase+side) +
                    .062*sin(x*20+phase*1.5+d.z+side) + f**4*(.48+d.phase*.23);
          ctx.lineTo(center+side*x*radius,Y(u));
        }
        ctx.stroke();
      }
    }

    // Project intertwined ribbons with a little depth. Their brightest
    // portions and the particles below ride the same upward disturbance.
    function currents(head,active) {
      ctx.strokeStyle = ink;
      const steps = 100;
      for (let j=0;j<54;j++) {
        const d = dust[80+j], hand = j%2 ? 1 : -1;
        const angle = d.x*.55+hand*.33;
        const outer = (j%3===0);
        ctx.lineWidth = .43+d.size*.45;
        ctx.globalAlpha = outer ? .06 : .068+d.size*.07;
        ctx.beginPath();
        for (let k=0;k<=steps;k++) {
          const u = -.36+2.82*k/steps;
          const r = radius*spread(u);
          const phi = 4.15*u - turns*2 + angle + .29*sin(5*u-3*turns+d.x);
          const twist = sin(phi) + .12*sin(3*phi+d.angle);
          const envelope = outer ? .46+.34*d.phase : .11+.23*d.phase;
          const crest = active * bell((head-u-.13)*4.6);
          const x = center + r*(hand*twist*envelope*(1+.24*crest) + .09*d.z);
          const y = Y(u) + pitch*(.05*cos(phi)+d.z*.043)*hand;
          ctx.lineTo(x,y);
        }
        ctx.stroke();
      }
    }

    function motes(head,active) {
      ctx.fillStyle = ink;
      for (const d of dust) {
        const u = (d.phase+turns*d.speed/TAU)%1*2.92-.42;
        const phi = u*6.7-turns*2+d.angle;
        const r = radius*spread(u);
        const x = center + r*(.97*d.x*sin(phi)+.19*d.z);
        const y = Y(u)+pitch*.045*cos(phi);
        const hot = active*bell((u-head+.17)*4.3);
        const a = edge(u)*(.54+.33*cos(phi)+hot*.31);
        const s = d.size*(1+hot*.29);
        ctx.globalAlpha = min(1,a);
        ctx.fillRect(x,y,s,s);
        if (s>1.12 && a>.36) {
          const color = lights[min(2,max(0,Math.round(u)))];
          bloom(color,x,y,4*s,4*s,.48*a);
          ctx.globalAlpha = min(1,a);
          star(x,y,1.09*s);
        }
      }
    }
// Each core briefly ejects a spray of embers. Initial velocities span
    // the blue reservoir, a smaller emerald fountain and a fine violet crown.
    function burst(i,age,power) {
      const color = lights[i], y = ys[i], r = radius*spread(i);
      bloom(color,center,y,r*.93,pitch*.81,.235+.43*power);
      bloom(color,center,y,r*.46,pitch*.5,.29+.43*power);
      bloom(color,center,y,r*.91,5+power*7,power*.53);
      bloom(pearl,center,y,r*(.09+.35*power),1+power*1.7,.28+.44*power);
      bloom(pearl,center,y,5+power*13,4+power*10,.36+power*.48);
      if (power>.06) {
        ctx.fillStyle = '#fff7de';
        ctx.globalAlpha = power;
        star(center,y,2+power*5);
      }
      if (age<0 || age>1.65) return;
      ctx.strokeStyle = cores[i].dot;
      for (let j=0;j<185;j++) {
        const d = dust[600+i*185+j];
        const t = (age-d.phase*.27)*(.73+d.size*.53);
        if (t<=0 || t>=1.13) continue;
        const dx = d.x*(1.12+.52*d.z);
        const dy = (1+1.03*abs(d.z))*(i===2 ? .78 : 1.05);
        const u = i+t*(dy-1.36*t);
        // Air drag slows the sideways spray, keeping the upward thrust dominant.
        const vx = exp(-1.46*t);
        const px = center + r*(dx*(1-vx)/1.46 + .045*t*sin(14*t+d.angle));
        const py = Y(u);
        const a = (1-t/1.13)*edge(u)*clamp(t*17);
        const tail = min(t,.04+d.size*.054);
        ctx.globalAlpha = a*(.45+.49*d.phase);
        ctx.lineWidth = d.size*.83;
        ctx.beginPath();
        ctx.moveTo(px,py);
        ctx.lineTo(px-r*dx*vx*tail,py+pitch*(dy-2.72*t)*tail);
        ctx.stroke();
        if (d.size>1.03) bloom(pearl,px,py,3,3,.57*a);
      }
    }

    // A broad wave launches first. Its leading edge winds round the rising
    // column, compresses through the next core and leaves a luminous tail.
    function surge(head,active) {
      if (active<=.001) return;
      const y = Y(head), r = radius*spread(head);
      const reach = r*.63;
      for (let i=0;i<3;i++) {
        const weight=bell((head-i)*1.7);
        bloom(lights[i],center,y,reach*1.3,pitch*.62,.42*active*weight);
      }
      bloom(gold,center,y,reach*.47,pitch*.29,.29*active);
      const wake = ctx.createLinearGradient(0,y,0,y+pitch);
      wake.addColorStop(0,'#fff5d6');
      wake.addColorStop(.26,'#ffd993a8');
      wake.addColorStop(.85,'#fbbe7500');
      for (let j=0; j<62; j++) {
        const d = dust[340+j];
        const gap = min(.86+.12*d.z,head+.43);
        const phase = d.angle+turns*3;
        const molten = j%3===0;
        ctx.strokeStyle = molten ? wake : ink;
        ctx.lineWidth = .5+d.size*.55;
        ctx.globalAlpha = active*(.085+.146*d.size);
        ctx.beginPath();
        for (let k=0;k<=32;k++) {
          const f=k/32;
          const u=head-f*gap;
          const lobe=.49+.48*d.phase;
          const twist=sin(phase+u*1.5+.34*sin(u*5+turns));
          const a=(.046+f*lobe)*d.x*(molten ? .29 : .68);
          const px=center+radius*spread(u)*a*twist;
          const py=Y(u)+pitch*(.052+d.z*.04)*cos(phase+u*6.9)*f;
          ctx.lineTo(px,py);
        }
        ctx.stroke();
      }
      for (let j=0;j<620;j++) {
        const d=dust[1000+j];
        const g=(d.phase+turns*d.speed/TAU)%1;
        const u=head-.89*g+.1*d.z;
        const phi=d.angle+u*6.9-turns*2;
        const dx=(.16+.74*g)*d.x*sin(phi);
        const px=center+radius*spread(u)*dx;
        const py=Y(u);
        const a=active*(1-g)*edge(u)*.77;
        ctx.globalAlpha=a;
        ctx.fillStyle = j%5===0 ? '#ffe7b2' : ink;
        ctx.fillRect(px,py,d.size*1.4,d.size*1.65);
        if (d.size>1.12) bloom(pearl,px,py,4,4,.49*a);
      }
      bloom(pearl,center,y,min(27,reach*.27),12,.75*active);
      ctx.fillStyle='#fff9db';
      ctx.globalAlpha=active;
      star(center,y,4.2);
    }

    function paint(drawField = true) {
      if (!width || !height) return;
      const t = elapsed % cycle;
      turns = t * TAU / cycle;
      const still = paused && motion.matches;
      const p = (t-ignition)/travel;
      const i = floor(p), k = p-i;
      // Slow near the cores and accelerate out of each one.
      const head = p<0 ? p*.76 : p>2 ? 2+(p-2)*.75 : i+mix(k,ease(k),.59);
      const active = still ? 0 : ease(clamp(t/.48))*ease(clamp((cycle-t)/1.48));
      const launch = (t>cycle-1.4 ? t-cycle : t)-ignition;
      if (drawField) {
        ctx.clearRect(0,0,width,height);
        smoke(head,active);
        source(still ? .4 : bell(launch/.65));
        currents(head,active);
        motes(head,active);
        surge(head,active);
      }
      for (let n=0;n<cores.length;n++) {
        const age = n===0 ? launch : t-ignition-travel*n;
        const power = still ? .34 : bell(age/(age<0 ? .28 : .58));
        rows[n].style.setProperty('--pulse',power.toFixed(2));
        // The halo fades more slowly but peaks on the exact frame of the burst.
        books[n].style.setProperty('--book-glow',still ? '0' : Math.sqrt(power).toFixed(3));
        if (drawField) burst(n,still ? -1 : age,power);
      }
    }

    function layout() {
      const rect = canvas.getBoundingClientRect();
      if (closed || !rect.width || !rect.height) return;
      width = rect.width;
      height = rect.height;
      center = width/2;
      radius = width*.44;
      rows.forEach((row,i) => {
        const r = row.getBoundingClientRect();
        ys[i] = r.top + r.height/2 - rect.top;
      });
      pitch = (ys[0]-ys[2])/2;
      const scale = min(2,window.devicePixelRatio || 1);
      canvas.width = Math.round(width*scale);
      canvas.height = Math.round(height*scale);
      ctx.setTransform(canvas.width/width,0,0,canvas.height/height,0,0);
      ctx.globalCompositeOperation = 'lighter';
      ink = ctx.createLinearGradient(0,Y(-.45),0,Y(2.5));
      for (const [u,c] of [[-.45,'#5795ff00'],[-.12,'#5aa4ff'],[.36,'#4baeff'],[.8,'#48ebc1'],
          [1.18,'#66ffb6'],[1.54,'#917aff'],[2,'#d68bff'],[2.48,'#c281ff00']]) {
        ink.addColorStop((u+.45)/2.95,c);
      }
      mist.width = Math.round(min(412,width*.79));
      mist.height = Math.round(min(218,height*.69));
      pixels = vapor.createImageData(mist.width,mist.height);
      paint();
      button.hidden = false;
    }

    function tick(now) {
      if (now-previous > 1000/30-1) {
        if (previous) elapsed += min(80,now-previous)/1000;
        previous = now;
        paint(visible.has(stage));
      }
      frame = requestAnimationFrame(tick);
    }
    function sync() {
      cancelAnimationFrame(frame);
      previous = 0;
      const label = paused ? button.dataset.play : button.dataset.pause;
      button.classList.toggle('paused',paused);
      button.setAttribute('aria-label',label);
      button.title = label;
      if (visible.size && !closed && !paused && !document.hidden) frame = requestAnimationFrame(tick);
    }
    function preference() {
      paused = motion.matches;
      paint();
      sync();
    }
    button.onclick = () => {paused = !paused; sync()};
    const resize = new ResizeObserver(layout);
    resize.observe(canvas);
    // On phones the books can occupy the whole screen below the plume.
    const view = new IntersectionObserver(entries => {
      const running = visible.size > 0;
      for (const entry of entries) {
        if (entry.isIntersecting) visible.add(entry.target);
        else visible.delete(entry.target);
      }
      if (running !== (visible.size > 0)) sync();
    });
    view.observe(stage);
    books.forEach(book => view.observe(book));
    motion.addEventListener('change',preference);
    document.addEventListener('visibilitychange',sync);
    sync();
    return () => {
      closed = true;
      cancelAnimationFrame(frame);
      resize.disconnect();
      view.disconnect();
      motion.removeEventListener('change',preference);
      document.removeEventListener('visibilitychange',sync);
    };
  }

  function mount() {
    const stage = main.querySelector('.rising-field');
    if (current === stage) return;
    dispose?.();
    current = stage;
    dispose = stage && attach(stage);
  }
  new MutationObserver(mount).observe(main,{childList:true});
  mount();
})();
