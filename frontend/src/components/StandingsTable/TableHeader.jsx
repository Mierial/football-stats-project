const TableHeader = () => {
    return (
        <div className="group-header">
            <button className="group-header__show">#</button>
            <p className="group-header__name">Команда</p>
            <p className="group-header__games">І</p>
            <p className="group-header__wins">В</p>
            <p className="group-header__drawes">Н</p>
            <p className="group-header__loses">П</p>
            <p className="group-header__goal-for">ЗМ</p>
            <p className="group-header__goal-against">ПМ</p>
            <p className="group-header__goal-difference">РМ</p>
            <p className="group-header__points">О</p>
        </div>
    );
};

export default TableHeader;