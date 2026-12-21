    // أول زيارة بتمشي على إعداد الجهاز (فاتح/غامق)؛ بعد ما المستخدم يختار بنحفظ اختياره
    (function(){
      /*
         بنقرا اختيار الطالب من localStorage بالمفتاح ict-theme.
         القيم المسموحة: 'dark' أو 'light' أو مفيش حاجة.
       */
      var t=null;
      try{t=localStorage.getItem('ict-theme');}catch(e){}
      var dark;
      if(t==='dark'){dark=true;}
      else if(t==='light'){dark=false;}
      /*
         مفيش اختيار محفوظ ⇒ نمشي على إعداد الجهاز نفسه (prefers-color-scheme).
         لو الجهاز غامق بيفتح غامق، ولو فاتح بيفتح فاتح. لو عايز الافتراضي يبقى فاتح دايمًا،
         سيبه من غير else ده (dark=false) بس ده هيخالف طلب وليد إنه يتبع الجهاز.
       */
      else{dark=!!(window.matchMedia&&window.matchMedia('(prefers-color-scheme: dark)').matches);}
      if(dark){document.documentElement.classList.add('dark');}
      else{document.documentElement.classList.remove('dark');}
    })();
