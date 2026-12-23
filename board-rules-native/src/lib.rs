use chasolver::{is_unwinnable_fast, winnability, Winnability};
use chess::{Board, Color};
use std::str::FromStr;

static mut INPUT: [u8; 256] = [0; 256];

#[no_mangle]
pub extern "C" fn input_ptr() -> *mut u8 {
    std::ptr::addr_of_mut!(INPUT).cast::<u8>()
}

// 1 = proven unwinnable, 0 = proven winnable in full mode or not
// established as unwinnable in fast mode, -1 = unresolved/invalid.
#[no_mangle]
pub extern "C" fn adjudicate(length: usize, side: u32, full: u32) -> i32 {
    if length > 256 || side > 1 {
        return -1;
    }
    let bytes = unsafe { std::slice::from_raw_parts(input_ptr(), length) };
    let Ok(fen) = std::str::from_utf8(bytes) else { return -1 };
    let Ok(board) = Board::from_str(fen) else { return -1 };
    let color = if side == 0 { Color::White } else { Color::Black };
    if full == 0 {
        return i32::from(is_unwinnable_fast(&board, color));
    }
    match winnability(&board, color) {
        Some(Winnability::Unwinnable) => 1,
        Some(Winnability::Winnable { .. }) => 0,
        None => -1,
    }
}
