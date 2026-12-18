import {templeProduct} from './public/js/temple-merchandise.js';

const incense='temple_incense', flower='temple_patriarch_flowers', candle='temple_beeswax', lantern='temple_lotus_lantern';
const groups={
  daily:[
    ['login','Đăng nhập điểm danh','Đăng nhập mỗi ngày',1,10,0,0],
    ['cinema','Tham gia một phòng chiếu','Vào một rạp bất kì',1,7,10,0],
    ['seat','Chọn một chỗ ngồi','Ngồi vào một ghế trống',1,5,0,0],
    ['chat','Gửi trò chuyện 5 lần','Gửi 5 tin nhắn hợp lệ',5,8,0,0],
    ['action','Thực hiện một hành động','Hoàn thành một động tác',1,5,0,0],
    ['media','Chia sẻ một nội dung','Thêm một nội dung media',1,6,0,0],
    ['meditation','Tham gia phòng thiền','Hoàn thành một lượt thiền tịnh ở phòng thiền',1,15,0,5],
    ['attendance','Ở lại cùng bạn bè','Tích lũy 10 phút trong các rạp',600000,16,10,1],
    ['plant','Trồng một cây','Trồng cây trong vườn cây ở chùa An Lạc',1,10,10,0],
    ['incense','Thắp một nén hương','Thắp hương ở chùa An Lạc',1,7,5,0],
    ['bell','Đánh chuông','Thỉnh một hồi chuông',1,8,5,0],
    ['sweep','Quét sân vườn','Ra sân, di chuyển tới chỗ có lá để quét sân',1,8,5,0],
    ['bow','Bái tổ 30 lần','Hoàn thành 30 lần bái tổ sư',30,15,0,2,[[lantern,1]]],
    ['templeSit','Đả tọa 7 phút','Đả tọa tịnh bồ đoàn ở chùa An Lạc 7 phút',420000,15,0,2]
  ],
  weekly:[
    ['media','Chia sẻ nội dung 30 lần','Thêm 30 nội dung media hợp lệ',30,15,20,0],
    ['plant','Trồng 20 cây','Trồng 20 cây trong vườn cây ở chùa An Lạc',20,20,20,5,[[flower,1]]],
    ['watch','Một giờ xem phim','Tích lũy 60 phút xem nội dung trong các rạp',3600000,20,15,2],
    ['templeSit','Một giờ tĩnh lặng','Tích lũy 60 phút đả tọa tại chùa An Lạc',3600000,50,15,2,[[candle,2],[incense,5]]],
    ['sweep','Quét sân 15 lần','Hoàn thành 15 lượt quét sân tại chùa An Lạc',15,25,20,2,[[lantern,1]]],
    ['bow','Bái tổ 200 lần','Hoàn thành 200 lần bái tổ sư',200,30,15,3,[[flower,3]]]
  ],
  achievements:[
    ['level','Đạt cấp 5','Bước đầu trên con đường tu luyện',5,0,30,0,[[incense,10]]],
    ['level','Đạt cấp 10','Con đường tu luyện phía trước',10,0,50,0,[[incense,15],[flower,5]]],
    ['level','Đạt cấp 15','Nỗ lực tu luyện',15,0,70,0,[[incense,20],[flower,10],[candle,5]]],
    ['level','Đạt cấp 30','Thành tựu đầu tiên',30,0,100,0,[[incense,35],[flower,15],[candle,10]]],
    ['level','Đạt cấp 50','Tinh tấn không ngừng',50,0,150,0,[[incense,40],[flower,20],[candle,20],[lantern,10]]],
    ['streak','15 ngày tu luyện','Tu luyện 15 ngày liên tục ở chùa An Lạc',15,100,0,20],
    ['streak','1 tháng không ngừng','Tu luyện 30 ngày liên tục ở chùa An Lạc',30,200,0,50],
    ['templeSit','Ngàn phút tĩnh tọa','1000 phút đả tọa ở chùa An Lạc',60000000,0,0,70,[['temple_patience_cushion',1]]],
    ['plant','Người gieo bóng râm','Trồng 50 cây',50,0,0,20,[[incense,5],['temple_lotus_pot',5]]],
    ['plant','Trăm năm trồng cây','Trồng 200 cây',200,0,0,40,[['temple_plant_parasol',5],['temple_sala_robe',1]]],
    ['bow','5 ngàn lần bái','Bái tổ sư 5000 lần',5000,0,0,60,[[flower,5],[lantern,5]]],
    ['bow','Vạn lần bái tổ','Bái tổ sư 10000 lần',10000,0,0,100,[[lantern,10],['temple_thien_ton_robe',1]]],
    ['fish','50 lần thả cá','Câu và thả cá 50 lần',50,0,100,0,[[lantern,5]]],
    ['fish','Trăm lần phóng sanh','Câu và thả cá 100 lần',100,0,200,10],
    ['sweep','Người quét sân chăm chỉ','Quét sân 200 lần',200,0,200,15,[['temple_plant_pine',15]]]
  ]
};
export const MISSIONS=Object.entries(groups).flatMap(([category,rows])=>rows.map(
  ([event,name,description,target,xp,copper,silver,items=[]])=>({
    id:category==='daily'?event:category==='weekly'?'weekly_'+event:'achievement_'+event+'_'+target,
    category,event,name,description,target,xp,copper,silver,duration:['attendance','watch','templeSit'].includes(event),
    items:items.map(([itemId,quantity])=>{
      const product=templeProduct(itemId);
      return {itemId,quantity,name:product.name,kind:product.kind};
    })
  })));
export const CULTIVATION=new Set(['incense','bell','bow','prayer','templeMeditation','templeSit','drum','rhythm','plant','sweep','fish']);

