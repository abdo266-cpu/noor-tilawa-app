var exec=require('cordova/exec');
function call(a,args){exec(null,function(e){console.error(e)},'Athan',a,args||[]);}
module.exports={schedule:function(l){call('schedule',[l])},test:function(s){call('test',[s])},stop:function(){call('stop')},permissions:function(first){call('permissions',[!!first])}};
