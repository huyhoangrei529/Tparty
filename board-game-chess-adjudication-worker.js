import {parentPort,workerData} from 'node:worker_threads';
import {timeoutBoardWinner} from './board-game-rules.js';

parentPort.postMessage({winner:timeoutBoardWinner(workerData.state,workerData.loser)});
