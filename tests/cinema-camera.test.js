import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Mesh, PlaneGeometry, PerspectiveCamera, Vector3} from 'three';
import {CINEMA_ROOM_IDS,SEAT_IDS,seatSittingPosition,CINEMA_SCREEN_Z,CINEMA_SCREEN_WIDTH,CINEMA_SCREEN_BOTTOM,
  OUTDOOR_SCREEN_Z,OUTDOOR_SEATING_ROW_WIDTH,OUTDOOR_STAGE_TOP,OUTDOOR_SCREEN_TO_STAGE_CLEARANCE} from '../public/js/shared.js';
import {cinemaWheelSteps,cinemaZoomTarget,cinemaScreenGeometry,frameCinemaScreen,cinemaObservationView,
  CINEMA_OBSERVATION_MODES} from '../public/js/cinema-camera.js';

function screen(room){
  const outdoor=room==='outdoor',width=outdoor?OUTDOOR_SEATING_ROW_WIDTH:CINEMA_SCREEN_WIDTH,height=width*9/16;
  const bottom=outdoor?OUTDOOR_STAGE_TOP+OUTDOOR_SCREEN_TO_STAGE_CLEARANCE:CINEMA_SCREEN_BOTTOM;
  const mesh=new Mesh(new PlaneGeometry(width,height));
  mesh.position.set(0,bottom+height/2,outdoor?OUTDOOR_SCREEN_Z:CINEMA_SCREEN_Z);
  return cinemaScreenGeometry(mesh);
}

function facingVector(yaw,pitch){
  return new Vector3(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch));
}

test('all four rooms provide reversible dolly travel and a naturally bounded lens for every observation view',()=>{
  for(const room of CINEMA_ROOM_IDS){
    for(const name of CINEMA_OBSERVATION_MODES){
      for(const aspect of [.42,1.6,2.16]){
        const view=cinemaObservationView(room,name,screen(room),aspect);
        assert.ok(view.min<view.distance&&view.distance<view.max);
        assert.ok(view.fov>=45&&view.fov<85);
        const near=cinemaZoomTarget(view.distance,1,view);
        const far=cinemaZoomTarget(view.distance,-1,view);
        assert.ok(near<view.distance&&far>view.distance);
        assert.ok(Math.abs(cinemaZoomTarget(near,-1,view)-view.distance)<1e-8);
        assert.ok(cinemaZoomTarget(view.min,-1,view)>view.min);
        assert.ok(cinemaZoomTarget(view.max,1,view)<view.max);
      }
    }
  }
  assert.equal(cinemaWheelSteps(3,1,720),cinemaWheelSteps(48,0,720));
  assert.equal(cinemaWheelSteps(-5,0,720),.05);
  assert.equal(cinemaWheelSteps(1,2,720),-1.4);
});

test('the default desktop panoramic camera keeps the entire screen in view in each cinema',()=>{
  const aspect=1280/840;
  for(const room of CINEMA_ROOM_IDS){
    const geometry=screen(room),view=cinemaObservationView(room,'wide',geometry,aspect);
    const camera=new PerspectiveCamera(view.fov,aspect,.1,180);
    camera.position.copy(view.origin);
    camera.lookAt(view.origin.clone().add(facingVector(view.yaw,view.pitch)));
    camera.updateMatrixWorld(true);
    for(const corner of geometry.corners){
      const {x,y,z}=corner.clone().project(camera);
      assert.ok(Math.abs(x)<.95&&Math.abs(y)<.95&&Math.abs(z)<1,room);
    }
  }
});

test('the seated perspective frames the measured screen corners for every seat within its lens limit',()=>{
  let cappedPortrait=0;
  for(const room of CINEMA_ROOM_IDS){
    const geometry=screen(room);
    for(const id of SEAT_IDS){
      const seat=seatSittingPosition(id,room),eye=new Vector3(seat.x,seat.y+1.40,seat.z-.25);
      for(const aspect of [.46,1.52,2.14]){
        const frame=frameCinemaScreen(eye,geometry,aspect);
        const camera=new PerspectiveCamera(frame.fov,aspect,.1,180);
        camera.position.copy(eye);
        camera.lookAt(eye.clone().add(facingVector(frame.yaw,frame.pitch)));
        camera.updateMatrixWorld(true);
        const corners=geometry.corners.map(point=>point.clone().project(camera));
        if(frame.fits)assert.ok(corners.every(point=>Math.abs(point.x)<.97&&Math.abs(point.y)<.97),room+' '+id);
        else if(aspect<1)cappedPortrait++;
        else assert.fail(room+' '+id+' could not frame on landscape');
        if(Math.abs(eye.x)>1)assert.ok(Math.abs(Math.sin(frame.yaw))>.02,room+' '+id);
      }
    }
  }
  assert.ok(cappedPortrait>0);
});
