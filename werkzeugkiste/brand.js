window.BRAND={
  name:'Werkzeugkiste',
  key:'rechner.werkzeugkiste',
  bar:['calc','sci','fx','price','timer'],
  hide:[],
  splash:'mark.svg',
  plusImg:'',
  // Zusatz-Werkzeuge: id, Kachel [Icon, Name, Gruppe], build() liefert das Panel
  extra:[
    {id:'ring',meta:['🎯','Ringrechner','Weiteres'],build:()=>window.RingrechnerBuild()}
  ]
};
