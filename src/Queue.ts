export default class Queue<T> {
  _stackPush: T[] = [];
  _stackPop: T[] = [];

  enqueue(value: T) {
    this._stackPush.push(value);
  }

  dequeue(): T | undefined {
    if (!this._stackPop.length) {
      while (this._stackPush.length) {
        this._stackPop.push(this._stackPush.pop()!);
      }
    }
    return this._stackPop.pop();
  }
}
