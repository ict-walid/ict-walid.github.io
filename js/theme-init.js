    // أول زيارة بتمشي على إعداد الجهاز (فاتح/غامق)؛ بعد ما المستخدم يختار بنحفظ اختياره
    (function(){
      var t=null;
      try{t=localStorage.getItem('ict-theme');}catch(e){}
      var dark;
      if(t==='dark'){dark=true;}
      else if(t==='light'){dark=false;}
      else{dark=!!(window.matchMedia&&window.matchMedia('(prefers-color-scheme: dark)').matches);}
      if(dark){document.documentElement.classList.add('dark');}
      else{document.documentElement.classList.remove('dark');}
    })();
