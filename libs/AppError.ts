export class AppError extends Error{
    status : number;
    origin : string;
    title : string;
    constructor(title : string, status : number, origin : string, message: string ){
        super(message);
        this.title = title;
        this.origin = origin;
        this.status = status;
    }
}