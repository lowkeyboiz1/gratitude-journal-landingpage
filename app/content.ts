import happy from '../assets/happy.webp'
import peaceful from '../assets/peaceful.webp'
import neutral from '../assets/neutral.webp'
import tired from '../assets/tired.webp'
import sad from '../assets/sad.webp'
import home from '../assets/screen-home.webp'
import gratitude from '../assets/screen-gratitude.webp'
import journey from '../assets/screen-journey.webp'
import past from '../assets/screen-past.webp'
import memory from '../assets/screen-memory.webp'
import basket from '../assets/screen-basket.webp'
import writer from '../assets/screen-prayer-writer.webp'
import prayer from '../assets/screen-prayer.webp'
import answer from '../assets/screen-answer.webp'

export const moods = [
  {
    icon: happy,
    name: 'Vui vẻ',
    prompt: 'Chuyện gì hôm nay khiến bạn bật cười?',
    note: 'Hôm nay mẹ kể một chuyện khiến cả nhà cười mãi.'
  },
  {
    icon: peaceful,
    name: 'Bình an',
    prompt: 'Lúc nào trong ngày bạn thấy lòng mình nhẹ nhất?',
    note: 'Cả nhà ngồi ăn cùng nhau, chẳng ai phải vội.'
  },
  {
    icon: neutral,
    name: 'Bình thường',
    prompt: 'Có điều quen thuộc nào bạn thấy đáng quý?',
    note: 'Vẫn quán quen, cô chủ nhớ mình thích ít đường.'
  },
  {
    icon: tired,
    name: 'Mệt mỏi',
    prompt: 'Điều gì đã giúp bạn đi qua một ngày dài?',
    note: 'Hôm nay anh đón mình về sớm.'
  },
  {
    icon: sad,
    name: 'Buồn',
    prompt: 'Bạn muốn viết lời cầu nguyện cho điều gì lúc này?',
    note: 'Xin cho con có đủ bình an để đi qua ngày hôm nay.'
  }
]
export const screens = {
  home: { image: home, title: 'Trang chủ Biết ơn' },
  gratitude: { image: gratitude, title: 'Viết điều cảm tạ' },
  journey: { image: journey, title: 'Bức tranh cảm xúc' },
  past: { image: past, title: 'Những ngày đã qua' },
  memory: { image: memory, title: 'Mẩu kí ức' },
  basket: { image: basket, title: 'Giỏ cầu nguyện' },
  writer: { image: writer, title: 'Viết lời cầu nguyện' },
  prayer: { image: prayer, title: 'Diễn tiến lời cầu nguyện' },
  answer: { image: answer, title: 'Đã được nhậm lời' }
}
export type Screen = keyof typeof screens
export const memories = [
  ['past', 'Tìm lại một ngày theo từ khóa.'],
  ['memory', 'Đọc lại từng điều đã viết.'],
  ['journey', 'Nhìn lại tâm trạng theo tháng.']
] as const
export const steps = [
  ['writer', 'Viết lời cầu nguyện', '“Xin cho gia đình con có thêm những bữa cơm bên nhau.”'],
  ['basket', 'Lưu vào giỏ', 'Chọn thư mục Gia đình để lần sau dễ tìm lại.'],
  ['prayer', 'Ghi thêm diễn tiến', '“Anh Hai vừa gọi về. Tối nay anh sẽ về kịp bữa cơm.”'],
  ['answer', 'Đánh dấu đã nhậm', 'Viết lời cảm tạ và chọn lưu vào phần Biết ơn hôm nay.']
] as const
export const questions = [
  ['Mình có thể viết mà chưa đăng nhập không?', 'Có. Bài viết ở chế độ khách được lưu tạm trên thiết bị này.'],
  [
    'Chưa nghĩ ra điều gì để viết thì sao?',
    'Chọn “Gợi ý cho mình” trên màn hình ghi chép. Bạn có thể bắt đầu với một điều nhỏ vừa xảy ra hôm nay.'
  ],
  [
    'Làm sao để viết tiếp một lời cầu nguyện?',
    'Mở lời cầu nguyện trong giỏ, chọn “Ghi thêm” ở phần Diễn tiến, sau đó lưu cập nhật.'
  ],
  [
    'Có thể lưu lời cầu nguyện vào nhật kí cảm tạ không?',
    'Khi được nhậm lời, chọn “Đã nhậm”, viết lời cảm tạ rồi chọn “Ghi vào Biết ơn hôm nay”.'
  ]
]
